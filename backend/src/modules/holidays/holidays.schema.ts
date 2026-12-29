// Saída dos feriados.
import { z } from 'zod'
import { ok } from '../../schemas/common'

export const holiday = z.object({ date: z.string(), name: z.string() })
export const holidayList = ok({ records: z.array(holiday) })
