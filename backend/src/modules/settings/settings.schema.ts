// Tipos de lançamento e horários de atendimento.
import { z } from 'zod'
import { DAY_KINDS } from '../../db/schema'
import { dateSchema, ok, timeSchema } from '../../schemas/common'

export const entryTypeBodySchema = z.strictObject({
    symbol: z.string().trim().toUpperCase().min(1, 'Informe o símbolo').max(4),
    description: z.string().trim().min(1, 'Informe a descrição').max(80),
    minutes: z.int().min(-10_000).max(10_000).nullable(),
})
export type EntryTypeBody = z.infer<typeof entryTypeBodySchema>

// a lista substitui a anterior: dia que não vem fica sem atendimento
export const hoursBodySchema = z.strictObject({
    hours: z
        .array(
            z
                .strictObject({ day: z.enum(DAY_KINDS), startsAt: timeSchema, endsAt: timeSchema })
                .refine((h) => h.startsAt < h.endsAt, 'O fim precisa ser depois do início'),
        )
        .max(DAY_KINDS.length)
        .refine((list) => new Set(list.map((h) => h.day)).size === list.length, 'Dia repetido'),
})
export type HoursBody = z.infer<typeof hoursBodySchema>

// com os dois horários o dia tem outro expediente; com os dois nulos, não há atendimento
export const dayHoursBodySchema = z
    .strictObject({ startsAt: timeSchema.nullable(), endsAt: timeSchema.nullable() })
    .refine(
        ({ startsAt, endsAt }) => (startsAt && endsAt ? startsAt < endsAt : !startsAt && !endsAt),
        'O fim precisa ser depois do início',
    )
export type DayHoursBody = z.infer<typeof dayHoursBodySchema>
export const dayHoursParams = z.object({ date: dateSchema })

export const hoursList = z.array(z.object({ day: z.enum(DAY_KINDS), startsAt: z.string(), endsAt: z.string() }))
export const dayHoursList = z.array(
    z.object({ date: z.string(), startsAt: z.string().nullable(), endsAt: z.string().nullable() }),
)

export const settingsResponse = ok({
    types: z.array(
        z.object({ id: z.string(), symbol: z.string(), description: z.string(), minutes: z.number().nullable() }),
    ),
    hours: hoursList,
    dayHours: dayHoursList,
})
