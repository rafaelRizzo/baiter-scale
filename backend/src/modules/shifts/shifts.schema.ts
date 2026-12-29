// Entrada e saída da escala.
import { z } from 'zod'
import { SHIFT_TYPES, STATUSES } from '../../db/schema'
import { dateSchema, ok, timeSchema } from '../../schemas/common'
import { holiday } from '../holidays/holidays.schema'
import { dayHoursList, hoursList } from '../settings/settings.schema'

export const shiftBodySchema = z
    .strictObject({
        date: dateSchema,
        type: z.enum(SHIFT_TYPES),
        collaboratorId: z.uuid(),
        note: z.string().trim().max(500).optional(),
        startsAt: timeSchema.optional(),
        endsAt: timeSchema.optional(),
    })
    .refine((s) => s.type !== 'on_call' || (!!s.startsAt && !!s.endsAt && s.startsAt < s.endsAt), {
        message: 'Informe o horário do sobre aviso, com o fim depois do início',
        path: ['endsAt'],
    })
export type ShiftBody = z.infer<typeof shiftBodySchema>

const range = z.object({ startsAt: z.string(), endsAt: z.string() })

export const shift = z.object({
    id: z.string(),
    date: z.string(),
    type: z.enum(SHIFT_TYPES),
    collaboratorId: z.string(),
    note: z.string().nullable(),
    // feriado sem nenhum crédito de horas para o responsável naquela data
    creditMissing: z.boolean(),
    ranges: z.array(range),
})

export const timeOff = z.object({
    date: z.string(),
    collaboratorId: z.string(),
    half: z.boolean(),
    startsAt: z.string().nullable(),
    endsAt: z.string().nullable(),
})
export const shiftList = ok({
    records: z.array(shift),
    // só quem está logado recebe o id do lançamento, para editar e apagar
    timeOff: z.array(timeOff.extend({ id: z.string() })),
})

export const publicLinkResponse = ok({ token: z.string() })
export const publicParams = z.object({ token: z.string().max(64) })
export const publicAvatarParams = publicParams.extend({ id: z.uuid() })
// só o necessário para saber quem trabalha: sem observação nem saldo, a página abre sem login
export const publicSchedule = ok({
    hours: hoursList,
    dayHours: dayHoursList,
    holidays: z.array(holiday),
    timeOff: z.array(timeOff),
    records: z.array(shift.pick({ id: true, date: true, type: true, collaboratorId: true, ranges: true })),
    people: z.array(
        z.object({
            id: z.string(),
            name: z.string(),
            color: z.string(),
            status: z.enum(STATUSES),
            offDays: z.array(z.number()),
            avatarUrl: z.string().nullable(),
        }),
    ),
})
