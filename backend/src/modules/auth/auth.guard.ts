// Guards de rota. Sempre async: guard síncrono sem `done` trava a requisição.
import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../../lib/app-error'
import { env } from '../../lib/env'
import type { AuthUser } from './auth.schema'
import { resume, SESSION_SECONDS } from './auth.service'

declare module 'fastify' {
    interface FastifyRequest {
        actor?: AuthUser
    }
}

export const SESSION_COOKIE = 'session'

export const setSessionCookie = (reply: FastifyReply, token: string) =>
    reply.setCookie(SESSION_COOKIE, token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: env.COOKIE_SECURE,
        maxAge: SESSION_SECONDS,
    })

export const authenticate = async (req: FastifyRequest, reply: FastifyReply) => {
    const token = req.cookies[SESSION_COOKIE]
    const user = token ? resume(token) : null
    if (!token || !user) throw new AppError('Sessão expirada, entre novamente', 401)
    req.actor = user
    setSessionCookie(reply, token)
}

export const requireActor = (req: FastifyRequest) => {
    if (!req.actor) throw new AppError('Sessão expirada, entre novamente', 401)
    return req.actor
}

const forbidden = () => new AppError('Você não tem permissão para isso', 403)

// super admin pode tudo o que o administrador pode
export const isAdmin = (user: AuthUser) => user.role !== 'collaborator'

const requireAdmin = async (req: FastifyRequest) => {
    if (!isAdmin(requireActor(req))) throw forbidden()
}

const requireSuperAdmin = async (req: FastifyRequest) => {
    if (requireActor(req).role !== 'super_admin') throw forbidden()
}

export const adminOnly = [authenticate, requireAdmin]
export const superAdminOnly = [authenticate, requireSuperAdmin]
