// Rotas de autenticação.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors, messageResponse } from '../../schemas/common'
import * as AuthController from './auth.controller'
import { authenticate } from './auth.guard'
import { changePasswordSchema, loginSchema, setupSchema, setupStatusResponse, userResponse } from './auth.schema'

export async function authRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>()
    const tags = ['Auth']
    const security = [{ cookieAuth: [] }]

    router.post(
        '/login',
        {
            config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
            schema: {
                tags,
                summary: 'Entrar',
                body: loginSchema,
                response: { 200: userResponse, 400: errors[400], 401: errors[401], 429: errors[429] },
            },
        },
        AuthController.login,
    )
    router.get(
        '/setup',
        { schema: { tags, summary: 'Precisa do primeiro acesso?', response: { 200: setupStatusResponse } } },
        AuthController.setupStatus,
    )
    router.post(
        '/setup',
        {
            config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
            schema: {
                tags,
                summary: 'Criar o super admin',
                body: setupSchema,
                response: {
                    201: userResponse,
                    400: errors[400],
                    403: errors[403],
                    409: errors[409],
                    429: errors[429],
                },
            },
        },
        AuthController.setup,
    )
    router.get(
        '/me',
        {
            onRequest: authenticate,
            schema: { tags, summary: 'Quem sou eu', security, response: { 200: userResponse, 401: errors[401] } },
        },
        AuthController.me,
    )
    router.post(
        '/logout',
        { schema: { tags, summary: 'Sair', response: { 200: messageResponse } } },
        AuthController.logout,
    )
    router.post(
        '/password',
        {
            onRequest: authenticate,
            config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
            schema: {
                tags,
                summary: 'Trocar a própria senha',
                security,
                body: changePasswordSchema,
                response: { 200: messageResponse, 400: errors[400], 401: errors[401], 429: errors[429] },
            },
        },
        AuthController.changePassword,
    )
}
