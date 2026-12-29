// Extrato: cada lançamento guarda a própria variação em minutos.
import { eq, max } from 'drizzle-orm'
import { db } from '../../db/client'
import { entries, entryTypes } from '../../db/schema'
import { AppError } from '../../lib/app-error'
import { statement } from '../../lib/balance'
import { isAdmin } from '../auth/auth.guard'
import type { AuthUser } from '../auth/auth.schema'
import { requireCollaborator } from '../collaborators/collaborators.service'
import type { EntryBody } from './entries.schema'

type Current = Pick<typeof entries.$inferSelect, 'typeId' | 'deltaMinutes'>

export const listEntries = (actor: AuthUser, collaboratorId: string) => {
    // o extrato alheio tem motivo médico e familiar: responde como se não existisse
    if (!isAdmin(actor) && actor.collaboratorId !== collaboratorId) {
        throw new AppError('Extrato não encontrado', 404)
    }
    const { openingMinutes } = requireCollaborator(collaboratorId)
    const rows = db.select().from(entries).where(eq(entries.collaboratorId, collaboratorId)).all()
    return { openingMinutes, records: statement(openingMinutes, rows) }
}

const resolveValues = (input: EntryBody, current?: Current) => {
    requireCollaborator(input.collaboratorId)
    const base = {
        collaboratorId: input.collaboratorId,
        date: input.date,
        typeId: input.typeId,
        note: input.note || null,
        startsAt: null as string | null,
        endsAt: null as string | null,
    }
    if (!input.typeId) return { ...base, deltaMinutes: 0, pending: true }

    const type = db.select().from(entryTypes).where(eq(entryTypes.id, input.typeId)).get()
    if (!type) throw new AppError('Tipo de lançamento inexistente', 400)

    if (type.minutes === null) {
        if (!input.minutes) throw new AppError('Informe o valor do ajuste, diferente de zero', 400)
        // o horário já explica o lançamento parcial
        if (!base.note && !input.startsAt) throw new AppError('Ajuste manual exige observação', 400)
        const range = { startsAt: input.startsAt ?? null, endsAt: input.endsAt ?? null }
        return { ...base, ...range, deltaMinutes: input.minutes, pending: false }
    }
    // mesmo tipo de antes mantém o valor gravado na época
    const deltaMinutes = current?.typeId === type.id ? current.deltaMinutes : type.minutes
    return { ...base, deltaMinutes, pending: false }
}

const requireEntry = (id: string) => {
    const row = db.select().from(entries).where(eq(entries.id, id)).get()
    if (!row) throw new AppError('Lançamento não encontrado', 404)
    return row
}

export const createEntry = (input: EntryBody, authorId: string) => {
    const values = resolveValues(input)
    db.transaction((tx) => {
        const last = tx
            .select({ seq: max(entries.seq) })
            .from(entries)
            .get()
        tx.insert(entries)
            .values({ ...values, authorId, seq: (last?.seq ?? 0) + 1 })
            .run()
    })
}

export const updateEntry = (id: string, input: EntryBody) => {
    const values = resolveValues(input, requireEntry(id))
    db.update(entries).set(values).where(eq(entries.id, id)).run()
}

export const deleteEntry = (id: string) => {
    requireEntry(id)
    db.delete(entries).where(eq(entries.id, id)).run()
}
