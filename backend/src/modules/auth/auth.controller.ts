// Controllers de autenticação.
import type { FastifyReply, FastifyRequest } from 'fastify'
import { withErrorHandling } from '../../lib/errors'
import { requireActor, SESSION_COOKIE, setSessionCookie } from './auth.guard'
import { changePasswordSchema, loginSchema, setupSchema } from './auth.schema'
import * as AuthService from './auth.service'

export const login = withErrorHandling(async (req: FastifyRequest, reply: FastifyReply) => {
    const body = loginSchema.parse(req.body)
    const { token, user } = await AuthService.login(body.login, body.password)
    setSessionCookie(reply, token)
    return reply.send({ success: true, message: 'Bem-vindo', user })
})

export const setupStatus = withErrorHandling((_req, reply) =>
    reply.send({ success: true, message: 'Primeiro acesso', needsSetup: AuthService.needsSetup() }),
)

export const setup = withErrorHandling(async (req: FastifyRequest, reply: FastifyReply) => {
    const { token, user } = await AuthService.setup(setupSchema.parse(req.body))
    setSessionCookie(reply, token)
    return reply.code(201).send({ success: true, message: 'Super admin criado', user })
})

export const me = withErrorHandling((req, reply) =>
    reply.send({ success: true, message: 'Sessão ativa', user: requireActor(req) }),
)

export const logout = withErrorHandling((req, reply) => {
    const token = req.cookies[SESSION_COOKIE]
    if (token) AuthService.logout(token)
    reply.clearCookie(SESSION_COOKIE, { path: '/' })
    return reply.send({ success: true, message: 'Até logo' })
})

export const changePassword = withErrorHandling(async (req, reply) => {
    const body = changePasswordSchema.parse(req.body)
    const token = req.cookies[SESSION_COOKIE] ?? ''
    await AuthService.changePassword(requireActor(req).id, token, body.currentPassword, body.newPassword)
    return reply.send({ success: true, message: 'Senha alterada' })
})
