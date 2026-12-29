// Tratamento central de erro: todo controller passa por withErrorHandling.
import type { FastifyReply, FastifyRequest } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import { ZodError } from 'zod'
import { AppError } from './app-error'
import { logger } from './logger'

export { AppError }

export function handleError(reply: FastifyReply, error: unknown, req: FastifyRequest) {
    reply.header('x-request-id', req.id)

    if (error instanceof ZodError) {
        const errors = error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))
        return reply.code(400).send({ success: false, message: 'Erro de validação', errors })
    }
    if (hasZodFastifySchemaValidationErrors(error)) {
        const errors = error.validation.map((issue) => ({ path: issue.instancePath, message: issue.message }))
        return reply.code(400).send({ success: false, message: 'Erro de validação', errors })
    }
    if (error instanceof AppError) {
        return reply.code(error.statusCode).send({ success: false, message: error.message })
    }
    const status = (error as { statusCode?: unknown }).statusCode
    if (typeof status === 'number' && status >= 400 && status < 500) {
        const message = status === 429 ? 'Muitas tentativas, aguarde um instante' : 'Requisição inválida'
        return reply.code(status).send({ success: false, message })
    }
    logger.error({ event: 'request.unhandled_error', reqId: req.id, err: error })
    return reply.code(500).send({ success: false, message: 'Erro interno do servidor' })
}

export const withErrorHandling =
    (handler: (req: FastifyRequest, reply: FastifyReply) => unknown) =>
    // any: o tipo da resposta de cada rota é conferido em tempo de execução pelo schema de `response`
    async (req: FastifyRequest, reply: FastifyReply): Promise<any> => {
        try {
            return await handler(req, reply)
        } catch (error) {
            return handleError(reply, error, req)
        }
    }

// Violação de UNIQUE ou de chave primária no SQLite, mesmo embrulhada pelo Drizzle em `cause`.
export const isUniqueViolation = (error: unknown): boolean => {
    let current = error as { code?: unknown; cause?: unknown } | undefined
    for (let depth = 0; depth < 3 && current; depth++) {
        if (current.code === 'SQLITE_CONSTRAINT_UNIQUE' || current.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') return true
        current = current.cause as typeof current
    }
    return false
}

export const rethrowUniqueConflict = (error: unknown, message: string): never => {
    if (isUniqueViolation(error)) throw new AppError(message, 409)
    throw error
}
