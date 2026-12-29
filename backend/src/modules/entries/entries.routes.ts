// Rotas do extrato: colaborador lê o próprio, admin lê e altera todos.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors, idParams, messageResponse } from '../../schemas/common'
import { adminOnly, authenticate } from '../auth/auth.guard'
import * as EntriesController from './entries.controller'
import { entriesQuery, entryBodySchema, entryList } from './entries.schema'

export async function entriesRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>()
    const tags = ['Entries']
    const security = [{ cookieAuth: [] }]
    const denied = { 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404] }

    router.get(
        '/',
        {
            onRequest: authenticate,
            schema: {
                tags,
                summary: 'Extrato de um colaborador',
                security,
                querystring: entriesQuery,
                response: { 200: entryList, ...denied },
            },
        },
        EntriesController.list,
    )
    router.post(
        '/',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Cria lançamento',
                security,
                body: entryBodySchema,
                response: { 201: messageResponse, ...denied },
            },
        },
        EntriesController.create,
    )
    router.put(
        '/:id',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Altera lançamento',
                security,
                params: idParams,
                body: entryBodySchema,
                response: { 200: messageResponse, ...denied },
            },
        },
        EntriesController.update,
    )
    router.delete(
        '/:id',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Apaga lançamento',
                security,
                params: idParams,
                response: { 200: messageResponse, ...denied },
            },
        },
        EntriesController.remove,
    )
}
