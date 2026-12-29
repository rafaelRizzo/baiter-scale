// Colaboradores e saldos.
import { and, asc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { db } from '../../db/client'
import { avatars, collaborators, entries, shifts, users } from '../../db/schema'
import { AppError } from '../../lib/app-error'
import { balances, today } from '../../lib/balance'
import { rethrowUniqueConflict } from '../../lib/errors'
import type { createCollaboratorSchema, updateCollaboratorSchema } from './collaborators.schema'

export const requireCollaborator = (id: string) => {
    const row = db.select().from(collaborators).where(eq(collaborators.id, id)).get()
    if (!row) throw new AppError('Colaborador não encontrado', 404)
    return row
}

// quem tem foto, com o momento da troca: entra no endereço para o navegador não mostrar a antiga
export const avatarVersions = () =>
    new Map(
        db
            .select({ id: avatars.collaboratorId, updatedAt: avatars.updatedAt })
            .from(avatars)
            .all()
            .map((a) => [a.id, a.updatedAt]),
    )

export const listCollaborators = (reference = today()) => {
    const movements = db.select().from(entries).all()
    const photos = avatarVersions()
    return db
        .select()
        .from(collaborators)
        .orderBy(asc(collaborators.name))
        .all()
        .map((person) => {
            const own = movements.filter((e) => e.collaboratorId === person.id)
            return {
                ...person,
                avatarUrl: photos.has(person.id)
                    ? `/api/v1/collaborators/${person.id}/avatar?v=${photos.get(person.id)}`
                    : null,
                ...balances(person.openingMinutes, own, reference),
                pendingCount: own.filter((e) => e.pending).length,
            }
        })
}

export const createCollaborator = (input: z.infer<typeof createCollaboratorSchema>) => {
    try {
        db.insert(collaborators).values(input).run()
    } catch (error) {
        rethrowUniqueConflict(error, 'Já existe um colaborador com esse nome')
    }
}

export const updateCollaborator = (id: string, input: z.infer<typeof updateCollaboratorSchema>) => {
    requireCollaborator(id)
    try {
        db.update(collaborators).set(input).where(eq(collaborators.id, id)).run()
    } catch (error) {
        rethrowUniqueConflict(error, 'Já existe um colaborador com esse nome')
    }
}

// apaga o histórico junto (a foto sai em cascata). O acesso de colaborador sai também;
// o de administrador só perde o vínculo, para ninguém apagar quem cuida do sistema
export const deleteCollaborator = (id: string) => {
    requireCollaborator(id)
    db.transaction((tx) => {
        tx.delete(users)
            .where(and(eq(users.collaboratorId, id), eq(users.role, 'collaborator')))
            .run()
        tx.update(users).set({ collaboratorId: null }).where(eq(users.collaboratorId, id)).run()
        tx.delete(entries).where(eq(entries.collaboratorId, id)).run()
        tx.delete(shifts).where(eq(shifts.collaboratorId, id)).run()
        tx.delete(collaborators).where(eq(collaborators.id, id)).run()
    })
}

export const AVATAR_MAX_BYTES = 10 * 1024 * 1024

// o tipo vem do conteúdo: cabeçalho e extensão são o que quem envia quiser
const imageMime = (data: Buffer) => {
    if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg'
    if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
    return null
}

export const saveAvatar = (collaboratorId: string, data: unknown) => {
    requireCollaborator(collaboratorId)
    const mime = Buffer.isBuffer(data) ? imageMime(data) : null
    if (!Buffer.isBuffer(data) || !mime) throw new AppError('Envie uma imagem JPG ou PNG', 400)
    const row = { collaboratorId, mime, data, updatedAt: Date.now() }
    db.insert(avatars).values(row).onConflictDoUpdate({ target: avatars.collaboratorId, set: row }).run()
}

export const requireAvatar = (collaboratorId: string) => {
    const row = db.select().from(avatars).where(eq(avatars.collaboratorId, collaboratorId)).get()
    if (!row) throw new AppError('Sem foto', 404)
    return row
}

export const deleteAvatar = (collaboratorId: string) =>
    db.delete(avatars).where(eq(avatars.collaboratorId, collaboratorId)).run()
