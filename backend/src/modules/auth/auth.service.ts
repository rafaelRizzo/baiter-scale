// Login, sessão que renova a cada uso e troca de senha.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { and, eq, lt, ne } from 'drizzle-orm'
import { db } from '../../db/client'
import { DEFAULT_HOURS, DEFAULT_TYPES } from '../../db/defaults'
import { businessHours, entryTypes, sessions, users } from '../../db/schema'
import { AppError } from '../../lib/app-error'
import { env } from '../../lib/env'
import { rethrowUniqueConflict } from '../../lib/errors'
import type { AuthUser } from './auth.schema'

export const SESSION_SECONDS = 30 * 24 * 60 * 60

const fingerprint = (token: string) => createHash('sha256').update(token).digest('hex')
const expiry = () => new Date(Date.now() + SESSION_SECONDS * 1000)

const toAuthUser = ({ id, name, login, role, collaboratorId }: typeof users.$inferSelect): AuthUser => ({
    id,
    name,
    login,
    role,
    collaboratorId,
})

// conferência contra um valor fixo quando o usuário não existe: o tempo de resposta não revela quem existe
const dummyHash = Bun.password.hash('sem-usuario')

export const login = async (loginName: string, password: string) => {
    const user = db.select().from(users).where(eq(users.login, loginName)).get()
    const valid = await Bun.password.verify(password, user?.passwordHash ?? (await dummyHash))
    if (!user || !valid) throw new AppError('Usuário ou senha inválidos', 401)

    return openSession(user)
}

const openSession = (user: typeof users.$inferSelect) => {
    db.delete(sessions).where(lt(sessions.expiresAt, new Date())).run()
    const token = randomBytes(32).toString('base64url')
    db.insert(sessions)
        .values({ tokenHash: fingerprint(token), userId: user.id, expiresAt: expiry() })
        .run()
    return { token, user: toAuthUser(user) }
}

// sem super admin, inclusive em banco antigo que só tem administradores
export const needsSetup = () => !db.select().from(users).where(eq(users.role, 'super_admin')).limit(1).get()

const assertNeedsSetup = () => {
    if (!needsSetup()) throw new AppError('O primeiro acesso já foi feito', 409)
}

export const setup = async (input: { code: string; name: string; login: string; password: string }) => {
    assertNeedsSetup()
    if (!env.SETUP_CODE) throw new AppError('Defina SETUP_CODE (8 caracteres ou mais) e reinicie o app', 403)
    // compara impressões digitais: mesmo tamanho e tempo constante
    if (!timingSafeEqual(Buffer.from(fingerprint(input.code)), Buffer.from(fingerprint(env.SETUP_CODE)))) {
        throw new AppError('Código inválido', 403)
    }
    const passwordHash = await Bun.password.hash(input.password)
    try {
        const user = db.transaction((tx) => {
            // confere de novo: outra requisição pode ter criado enquanto a senha era processada
            assertNeedsSetup()
            if (!tx.select().from(entryTypes).limit(1).get()) tx.insert(entryTypes).values(DEFAULT_TYPES).run()
            if (!tx.select().from(businessHours).limit(1).get()) tx.insert(businessHours).values(DEFAULT_HOURS).run()
            return tx
                .insert(users)
                .values({ name: input.name, login: input.login, role: 'super_admin', passwordHash })
                .returning()
                .get()
        })
        return openSession(user)
    } catch (error) {
        return rethrowUniqueConflict(error, 'Esse usuário já existe')
    }
}

export const resume = (token: string) => {
    const tokenHash = fingerprint(token)
    const row = db
        .select()
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(eq(sessions.tokenHash, tokenHash))
        .get()
    if (!row || row.sessions.expiresAt < new Date()) return null
    db.update(sessions).set({ expiresAt: expiry() }).where(eq(sessions.tokenHash, tokenHash)).run()
    return toAuthUser(row.users)
}

export const logout = (token: string) =>
    db
        .delete(sessions)
        .where(eq(sessions.tokenHash, fingerprint(token)))
        .run()

export const changePassword = async (userId: string, token: string, current: string, next: string) => {
    const user = db.select().from(users).where(eq(users.id, userId)).get()
    if (!user || !(await Bun.password.verify(current, user.passwordHash))) {
        throw new AppError('Senha atual incorreta', 400)
    }
    const passwordHash = await Bun.password.hash(next)
    db.transaction((tx) => {
        tx.update(users).set({ passwordHash }).where(eq(users.id, userId)).run()
        tx.delete(sessions)
            .where(and(eq(sessions.userId, userId), ne(sessions.tokenHash, fingerprint(token))))
            .run()
    })
}
