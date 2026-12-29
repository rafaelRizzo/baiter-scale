// Acessos, gerenciados pelo admin.
import { z } from 'zod'
import { ROLES } from '../../db/schema'
import { ok } from '../../schemas/common'
import { authUser, newLoginSchema, passwordSchema } from '../auth/auth.schema'

const base = z.strictObject({
    name: z.string().trim().min(1, 'Informe o nome').max(80),
    login: newLoginSchema,
    role: z.enum(ROLES),
    collaboratorId: z.uuid().nullable(),
})
export const createUserSchema = base.extend({ password: passwordSchema })
// senha só muda se enviada
export const updateUserSchema = base.extend({ password: passwordSchema.optional() })

export const userList = ok({ records: z.array(authUser) })
