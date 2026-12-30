// Escala de sábados e feriados.
import { and, asc, eq, gt, gte, inArray, isNotNull, lt, or } from 'drizzle-orm'
import { db } from '../../db/client'
import { collaborators, entries, entryTypes, publicLink, shifts } from '../../db/schema'
import { AppError } from '../../lib/app-error'
import { today } from '../../lib/balance'
import { rethrowUniqueConflict } from '../../lib/errors'
import { avatarVersions, requireAvatar, requireCollaborator } from '../collaborators/collaborators.service'
import { listHolidays } from '../holidays/holidays.service'
import { listHours } from '../settings/settings.service'
import type { ShiftBody } from './shifts.schema'

// folga tirada do banco: id do lançamento, data, pessoa, se foi parcial e o horário; sem horas nem observação
export const listTimeOff = (from = '') =>
    db
        .select({
            id: entries.id,
            date: entries.date,
            collaboratorId: entries.collaboratorId,
            startsAt: entries.startsAt,
            endsAt: entries.endsAt,
            symbol: entryTypes.symbol,
        })
        .from(entries)
        .innerJoin(entryTypes, eq(entryTypes.id, entries.typeId))
        .where(
            and(
                or(
                    inArray(entryTypes.symbol, ['I', 'M']),
                    and(isNotNull(entries.startsAt), lt(entries.deltaMinutes, 0)),
                ),
                gte(entries.date, from),
            ),
        )
        .all()
        .map(({ symbol, ...row }) => ({
            ...row,
            // horário específico é sempre parcial; no sábado o expediente é curto e a meia folga cobre o dia
            half: !!row.startsAt || (symbol === 'M' && new Date(`${row.date}T00:00:00Z`).getUTCDay() !== 6),
        }))

// horários em que cada pessoa trabalhou por hora, por data
const workedRanges = () => {
    const ranges = new Map<string, { startsAt: string; endsAt: string }[]>()
    const rows = db
        .select()
        .from(entries)
        .where(and(isNotNull(entries.startsAt), gt(entries.deltaMinutes, 0)))
        .orderBy(asc(entries.startsAt))
        .all()
    for (const { date, collaboratorId, startsAt, endsAt } of rows) {
        if (!startsAt || !endsAt) continue
        const key = `${date}:${collaboratorId}`
        ranges.set(key, [...(ranges.get(key) ?? []), { startsAt, endsAt }])
    }
    return ranges
}

const listScheduled = () => {
    const ranges = workedRanges()
    return db
        .select()
        .from(shifts)
        .orderBy(asc(shifts.date))
        .all()
        .map((row) => ({
            ...row,
            ranges:
                row.type === 'on_call' && row.startsAt && row.endsAt
                    ? [{ startsAt: row.startsAt, endsAt: row.endsAt }]
                    : (ranges.get(`${row.date}:${row.collaboratorId}`) ?? []),
        }))
}

const DUPLICATE = 'Essa pessoa já está escalada nessa data'

// trocar o tipo limpa o horário do sobre aviso
const toRow = ({ note, startsAt, endsAt, ...input }: ShiftBody) => ({
    ...input,
    note: note || null,
    startsAt: input.type === 'on_call' ? (startsAt ?? null) : null,
    endsAt: input.type === 'on_call' ? (endsAt ?? null) : null,
})

// a observação pode ter motivo pessoal: só sai para administrador
export const listShifts = (withNotes = false) => {
    const credits = db
        .select({ date: entries.date, collaboratorId: entries.collaboratorId })
        .from(entries)
        // qualquer crédito do dia vale, inclusive caso especial: senão a tela oferece um segundo
        .where(gt(entries.deltaMinutes, 0))
        .all()
    const credited = new Set(credits.map((c) => `${c.date}:${c.collaboratorId}`))

    return listScheduled().map((row) => ({
        ...row,
        note: withNotes ? row.note : null,
        creditMissing: row.type === 'holiday' && !credited.has(`${row.date}:${row.collaboratorId}`),
    }))
}

const requireShift = (id: string) => {
    const row = db.select().from(shifts).where(eq(shifts.id, id)).get()
    if (!row) throw new AppError('Escala não encontrada', 404)
    return row
}

export const createShift = (input: ShiftBody) => {
    requireCollaborator(input.collaboratorId)
    try {
        db.insert(shifts).values(toRow(input)).run()
    } catch (error) {
        rethrowUniqueConflict(error, DUPLICATE)
    }
}

// editando um sobre aviso dividido, ninguém sai do intervalo que o dia já cobre;
// sozinho no dia o horário é livre. Para aumentar o intervalo: apagar e lançar de novo
const requireInsideOnCall = (id: string, input: ShiftBody) => {
    if (input.type !== 'on_call' || !input.startsAt || !input.endsAt) return
    const rows = db
        .select()
        .from(shifts)
        .where(and(eq(shifts.date, input.date), eq(shifts.type, 'on_call')))
        .all()
    if (!rows.some((row) => row.id !== id)) return
    const from = rows.flatMap((row) => row.startsAt ?? []).sort()[0] ?? input.startsAt
    const to =
        rows
            .flatMap((row) => row.endsAt ?? [])
            .sort()
            .at(-1) ?? input.endsAt
    if (input.startsAt < from || input.endsAt > to) {
        throw new AppError(`O horário precisa ficar dentro do sobre aviso do dia: ${from} às ${to}`, 400)
    }
}

export const updateShift = (id: string, input: ShiftBody) => {
    requireShift(id)
    requireCollaborator(input.collaboratorId)
    requireInsideOnCall(id, input)
    try {
        db.update(shifts).set(toRow(input)).where(eq(shifts.id, id)).run()
    } catch (error) {
        rethrowUniqueConflict(error, DUPLICATE)
    }
}

// as horas ganhas na escala saem junto: crédito de feriado ou por horário. Folga e ajuste manual ficam
export const deleteShift = (id: string) => {
    const { date, collaboratorId, type } = requireShift(id)
    db.transaction((tx) => {
        tx.delete(shifts).where(eq(shifts.id, id)).run()
        // sobre aviso nunca gera horas
        if (type === 'on_call') return
        const holidayTypes = tx
            .select({ id: entryTypes.id })
            .from(entryTypes)
            .where(inArray(entryTypes.symbol, ['FI', 'FM']))
        tx.delete(entries)
            .where(
                and(
                    eq(entries.date, date),
                    eq(entries.collaboratorId, collaboratorId),
                    gt(entries.deltaMinutes, 0),
                    or(inArray(entries.typeId, holidayTypes), isNotNull(entries.startsAt)),
                ),
            )
            .run()
    })
}

export const rotatePublicLink = () => {
    // v4 aleatório: o v7 dos ids é previsível pelo horário
    const token = crypto.randomUUID()
    db.transaction((tx) => {
        tx.delete(publicLink).run()
        tx.insert(publicLink).values({ token }).run()
    })
    return token
}

export const getPublicLink = () => db.select().from(publicLink).get()?.token ?? rotatePublicLink()

// 404 e não 401: não há sessão para pedir
const requirePublicLink = (token: string) => {
    if (!db.select().from(publicLink).where(eq(publicLink.token, token)).get()) {
        throw new AppError('Link não encontrado', 404)
    }
}

// a foto só sai para quem tem o link válido
export const publicAvatar = (token: string, collaboratorId: string) => {
    requirePublicLink(token)
    return requireAvatar(collaboratorId)
}

export const publicSchedule = (token: string) => {
    requirePublicLink(token)
    const photos = avatarVersions()
    return {
        holidays: listHolidays(),
        ...listHours(),
        // sem login: ausências passadas não saem
        timeOff: listTimeOff(today()),
        records: listScheduled(),
        people: db
            .select()
            .from(collaborators)
            .orderBy(asc(collaborators.name))
            .all()
            .map((person) => ({
                ...person,
                avatarUrl: photos.has(person.id)
                    ? `/api/v1/public/shifts/${token}/avatars/${person.id}?v=${photos.get(person.id)}`
                    : null,
            })),
    }
}
