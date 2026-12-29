// Monta o Fastify: segurança, docs, API em /api/v1 e, quando há build, o próprio site.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { constants } from 'node:zlib'
import compress from '@fastify/compress'
import cookie from '@fastify/cookie'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import swagger from '@fastify/swagger'
import scalar from '@scalar/fastify-api-reference'
import Fastify from 'fastify'
import { jsonSchemaTransform, serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { env } from './lib/env'
import { AppError, handleError } from './lib/errors'
import { logger } from './lib/logger'
import { authRoutes } from './modules/auth/auth.routes'
import { collaboratorsRoutes } from './modules/collaborators/collaborators.routes'
import { entriesRoutes } from './modules/entries/entries.routes'
import { holidaysRoutes } from './modules/holidays/holidays.routes'
import { settingsRoutes } from './modules/settings/settings.routes'
import { publicScheduleRoutes, shiftsRoutes } from './modules/shifts/shifts.routes'
import { usersRoutes } from './modules/users/users.routes'

const WEB_DIST = resolve(import.meta.dirname, '../../frontend/dist')
// o Vite põe a impressão digital no nome destes arquivos: mudou o conteúdo, mudou o endereço
const HASHED_ASSETS = resolve(WEB_DIST, 'assets')

export async function buildApp() {
    const app = Fastify({
        loggerInstance: logger,
        genReqId: () => Bun.randomUUIDv7(),
        // só um proxy da rede interna informa o IP: cabeçalho forjado de fora é ignorado
        trustProxy: env.TRUST_PROXY ? 'loopback,uniquelocal' : false,
    })

    app.setValidatorCompiler(validatorCompiler)
    app.setSerializerCompiler(serializerCompiler)
    app.setErrorHandler((error, req, reply) => handleError(reply, error, req))

    await app.register(cookie)
    // contador em memória: uma instância só
    await app.register(rateLimit, {
        max: 600,
        timeWindow: '1 minute',
        errorResponseBuilder: () => new AppError('Muitas tentativas, aguarde um instante', 429),
    })

    // fora do helmet: a página de docs usa script embutido
    if (env.NODE_ENV === 'development') {
        await app.register(swagger, {
            openapi: {
                info: { title: 'BAITER scale', version: '1.0.0' },
                components: { securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: 'session' } } },
            },
            transform: jsonSchemaTransform,
        })
        await app.register(scalar, { routePrefix: '/docs' })
    }

    await app.register(async (scope) => {
        // antes das rotas; qualidade 4 porque o padrão do brotli (11) é lento demais para comprimir na hora
        await scope.register(compress, { brotliOptions: { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } } })
        await scope.register(helmet, {
            // sem HTTPS (rede local), forçar upgrade deixaria o site em branco
            hsts: env.COOKIE_SECURE,
            contentSecurityPolicy: { directives: { upgradeInsecureRequests: env.COOKIE_SECURE ? [] : null } },
        })

        await scope.register(
            async (v1) => {
                v1.addHook('onSend', async (_req, reply) => {
                    // quem define o próprio cache (foto) fica como está
                    if (!reply.hasHeader('cache-control')) reply.header('cache-control', 'no-store')
                })
                await v1.register(authRoutes, { prefix: '/auth' })
                await v1.register(collaboratorsRoutes, { prefix: '/collaborators' })
                await v1.register(entriesRoutes, { prefix: '/entries' })
                await v1.register(shiftsRoutes, { prefix: '/shifts' })
                await v1.register(publicScheduleRoutes, { prefix: '/public/shifts' })
                await v1.register(holidaysRoutes, { prefix: '/holidays' })
                await v1.register(settingsRoutes, { prefix: '/settings' })
                await v1.register(usersRoutes, { prefix: '/users' })
            },
            { prefix: '/api/v1' },
        )

        scope.get('/health', async () => ({ success: true }))

        const serveWeb = existsSync(WEB_DIST)
        if (serveWeb) {
            await scope.register(fastifyStatic, {
                root: WEB_DIST,
                wildcard: false,
                // o resto (index.html, theme.js, logo) continua sendo conferido a cada visita
                setHeaders: (reply, path) => {
                    if (path.startsWith(HASHED_ASSETS)) {
                        reply.header('cache-control', 'public, max-age=31536000, immutable')
                    }
                },
            })
        }
        scope.setNotFoundHandler((req, reply) => {
            if (serveWeb && req.method === 'GET' && !req.url.startsWith('/api/')) return reply.sendFile('index.html')
            return reply.code(404).send({ success: false, message: 'Não encontrado' })
        })
    })

    return app
}
