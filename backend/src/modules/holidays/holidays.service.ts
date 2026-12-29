// Feriados: os nacionais vêm da BrasilAPI; os de SP e de Santo Anastácio não têm API e são uma lista fixa.
import { asc, like } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../db/client'
import { holidays } from '../../db/schema'
import { today } from '../../lib/balance'
import { logger } from '../../lib/logger'

type Holiday = typeof holidays.$inferInsert

// conferir com o decreto anual da prefeitura
const LOCAL = [
    { day: '01-22', name: 'Padroeiro de Santo Anastácio', scope: 'municipal' },
    { day: '07-09', name: 'Revolução Constitucionalista', scope: 'state' },
    { day: '11-19', name: 'Aniversário de Santo Anastácio', scope: 'municipal' },
    { day: '12-08', name: 'Nossa Senhora Imaculada Conceição', scope: 'municipal' },
] as const

const apiSchema = z
    .array(z.object({ date: z.iso.date(), name: z.string().min(1).max(120) }))
    .min(1)
    .max(100)

export const mergeHolidays = (year: number, national: { date: string; name: string }[]) => {
    const byDate = new Map<string, Holiday>()
    const local = LOCAL.map(({ day, name, scope }) => ({ date: `${year}-${day}`, name, scope }))
    for (const item of [...national.map((n) => ({ ...n, scope: 'national' as const })), ...local]) {
        const same = byDate.get(item.date)
        byDate.set(item.date, same ? { ...same, name: `${same.name} / ${item.name}` } : item)
    }
    return [...byDate.values()]
}

const fetchNational = async (year: number) => {
    const res = await fetch(`https://brasilapi.com.br/api/feriados/v1/${year}`, {
        signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`BrasilAPI respondeu ${res.status}`)
    return apiSchema.parse(await res.json())
}

export const syncHolidays = async (load = fetchNational) => {
    const current = Number(today().slice(0, 4))
    for (const year of [current, current + 1]) {
        try {
            const rows = mergeHolidays(year, await load(year))
            db.transaction((tx) => {
                tx.delete(holidays)
                    .where(like(holidays.date, `${year}-%`))
                    .run()
                tx.insert(holidays).values(rows).run()
            })
        } catch (error) {
            // o que já estava gravado continua; os locais entram mesmo sem internet
            logger.warn({ event: 'holidays.sync_failed', year, err: error })
            db.insert(holidays).values(mergeHolidays(year, [])).onConflictDoNothing().run()
        }
    }
}

export const listHolidays = () => db.select().from(holidays).orderBy(asc(holidays.date)).all()
