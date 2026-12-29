// Entrada e saída de autenticação.
import { z } from 'zod'
import { ROLES } from '../../db/schema'
import { ok } from '../../schemas/common'

export const passwordSchema = z.string().min(8, 'Mínimo de 8 caracteres').max(128)

export const newLoginSchema = z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,60}$/, 'De 3 a 60 letras sem acento, números, ponto ou traço')

export const setupSchema = z.strictObject({
    code: z.string().min(1, 'Informe o código').max(128),
    name: z.string().trim().min(1, 'Informe o nome').max(80),
    login: newLoginSchema,
    password: passwordSchema,
})

export const setupStatusResponse = ok({ needsSetup: z.boolean() })

export const loginSchema = z.strictObject({
    login: z.string().trim().toLowerCase().min(1, 'Informe o usuário').max(60),
    password: z.string().min(1, 'Informe a senha').max(128),
})

export const changePasswordSchema = z.strictObject({
    currentPassword: z.string().min(1, 'Informe a senha atual').max(128),
    newPassword: passwordSchema,
})

export const authUser = z.object({
    id: z.string(),
    name: z.string(),
    login: z.string(),
    role: z.enum(ROLES),
    collaboratorId: z.string().nullable(),
})
export type AuthUser = z.infer<typeof authUser>

export const userResponse = ok({ user: authUser })
