// Entrada e saída de colaboradores, com os saldos calculados.
import { z } from 'zod'
import { STATUSES } from '../../db/schema'
import { ok } from '../../schemas/common'

export const createCollaboratorSchema = z.strictObject({
    name: z.string().trim().min(1, 'Informe o nome').max(80),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida'),
    openingMinutes: z.int().min(-100_000).max(100_000),
    // sem default: no update parcial ele apagaria a folga
    offDays: z.array(z.int().min(0).max(6)).max(7).optional(),
})
export const updateCollaboratorSchema = createCollaboratorSchema
    .extend({ status: z.enum(STATUSES) })
    .partial()
    .refine((v) => Object.keys(v).length > 0, 'Informe ao menos um campo')

export const collaborator = z.object({
    id: z.string(),
    name: z.string(),
    color: z.string(),
    openingMinutes: z.number(),
    offDays: z.array(z.number()),
    status: z.enum(STATUSES),
    currentMinutes: z.number(),
    projectedMinutes: z.number(),
    pendingCount: z.number(),
    // muda a cada troca de foto, para o navegador não mostrar a antiga
    avatarUrl: z.string().nullable(),
})

export const collaboratorList = ok({ records: z.array(collaborator) })
