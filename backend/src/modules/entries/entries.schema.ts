// Entrada e saída do extrato.
import { z } from 'zod'
import { dateSchema, ok, timeSchema } from '../../schemas/common'

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

export const entryBodySchema = z
    .strictObject({
        collaboratorId: z.uuid(),
        date: dateSchema,
        // nulo: lançamento pendente, não soma
        typeId: z.uuid().nullable(),
        // só vale para o tipo manual
        minutes: z.int().min(-100_000).max(100_000).optional(),
        // lançamento parcial: os minutos têm de bater com o intervalo
        startsAt: timeSchema.optional(),
        endsAt: timeSchema.optional(),
        note: z.string().trim().max(500).optional(),
    })
    .refine(
        ({ startsAt, endsAt, minutes }) =>
            (!startsAt && !endsAt) ||
            (!!startsAt && !!endsAt && Math.abs(minutes ?? 0) === minutesOf(endsAt) - minutesOf(startsAt)),
        { path: ['endsAt'], message: 'Informe início e fim, com o fim depois do início' },
    )
export type EntryBody = z.infer<typeof entryBodySchema>

export const entriesQuery = z.object({ collaboratorId: z.uuid() })

export const entry = z.object({
    id: z.string(),
    collaboratorId: z.string(),
    date: z.string(),
    typeId: z.string().nullable(),
    deltaMinutes: z.number(),
    startsAt: z.string().nullable(),
    endsAt: z.string().nullable(),
    note: z.string().nullable(),
    pending: z.boolean(),
    balanceMinutes: z.number(),
})

export const entryList = ok({ openingMinutes: z.number(), records: z.array(entry) })
