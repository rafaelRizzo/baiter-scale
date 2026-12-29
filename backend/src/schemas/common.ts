// Schemas compartilhados: erros por status, mensagem de sucesso, id e data.
import { z } from 'zod'

const baseError = z.object({ success: z.literal(false), message: z.string() })

export const errors = {
    400: baseError.extend({ errors: z.array(z.object({ path: z.string(), message: z.string() })).optional() }),
    401: baseError,
    403: baseError,
    404: baseError,
    409: baseError,
    429: baseError,
}

export const messageResponse = z.object({ success: z.literal(true), message: z.string() })

export const ok = <T extends z.ZodRawShape>(shape: T) =>
    z.object({ success: z.literal(true), message: z.string(), ...shape })

export const idParams = z.object({ id: z.uuid() })

export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário inválido')

// data pura, sem horário nem fuso
export const dateSchema = z.iso.date('Data inválida')
