// Criação, alteração e remoção de acessos.
import { asc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { db } from '../../db/client'
import { sessions, users } from '../../db/schema'
import { AppError } from '../../lib/app-error'
import { rethrowUniqueConflict } from '../../lib/errors'
import { requireCollaborator } from '../collaborators/collaborators.service'
import type { createUserSchema, updateUserSchema } from './users.schema'

const DUPLICATE = 'Esse usuário já existe'

export const listUsers = () =>
    db
        .select({
            id: users.id,
            name: users.name,
            login: users.login,
            role: users.role,
            collaboratorId: users.collaboratorId,
        })
        .from(users)
        .orderBy(asc(users.name))
        .all()

export const createUser = async ({ password, ...input }: z.infer<typeof createUserSchema>) => {
    if (input.collaboratorId) requireCollaborator(input.collaboratorId)
    const passwordHash = await Bun.password.hash(password)
    try {
        db.insert(users)
            .values({ ...input, passwordHash })
            .run()
    } catch (error) {
        rethrowUniqueConflict(error, DUPLICATE)
    }
}

const requireUser = (id: string) => {
    const row = db.select().from(users).where(eq(users.id, id)).get()
    if (!row) throw new AppError('Acesso não encontrado', 404)
    return row
}

export const updateUser = async (actorId: string, id: string, input: z.infer<typeof updateUserSchema>) => {
    const current = requireUser(id)
    const { password, ...data } = input
    if (id === actorId && data.role !== current.role) throw new AppError('Você não pode mudar o próprio papel', 409)
    // a própria senha passa por /auth/password, que pede a atual e derruba as outras sessões
    if (id === actorId && password) throw new AppError('Troque a própria senha clicando no seu nome, no menu', 409)
    if (data.collaboratorId) requireCollaborator(data.collaboratorId)
    const passwordHash = password ? await Bun.password.hash(password) : undefined
    try {
        db.transaction((tx) => {
            tx.update(users)
                .set({ ...data, passwordHash })
                .where(eq(users.id, id))
                .run()
            // senha redefinida derruba as sessões abertas da pessoa
            if (passwordHash) tx.delete(sessions).where(eq(sessions.userId, id)).run()
        })
    } catch (error) {
        rethrowUniqueConflict(error, DUPLICATE)
    }
}

export const deleteUser = (actorId: string, id: string) => {
    if (id === actorId) throw new AppError('Você não pode apagar o próprio acesso', 409)
    requireUser(id)
    db.delete(users).where(eq(users.id, id)).run()
}
