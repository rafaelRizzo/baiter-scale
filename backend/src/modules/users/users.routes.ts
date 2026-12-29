// Rotas de acessos, só super admin.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors, idParams, messageResponse } from '../../schemas/common'
import { superAdminOnly } from '../auth/auth.guard'
import * as UsersController from './users.controller'
import { createUserSchema, updateUserSchema, userList } from './users.schema'

export async function usersRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>()
    const tags = ['Users']
    const security = [{ cookieAuth: [] }]
    const denied = { 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 409: errors[409] }

    router.get(
        '/',
        {
            onRequest: superAdminOnly,
            schema: { tags, summary: 'Lista acessos', security, response: { 200: userList, ...denied } },
        },
        UsersController.list,
    )
    router.post(
        '/',
        {
            onRequest: superAdminOnly,
            schema: {
                tags,
                summary: 'Cria acesso',
                security,
                body: createUserSchema,
                response: { 201: messageResponse, ...denied },
            },
        },
        UsersController.create,
    )
    router.put(
        '/:id',
        {
            onRequest: superAdminOnly,
            schema: {
                tags,
                summary: 'Altera acesso',
                security,
                params: idParams,
                body: updateUserSchema,
                response: { 200: messageResponse, ...denied },
            },
        },
        UsersController.update,
    )
    router.delete(
        '/:id',
        {
            onRequest: superAdminOnly,
            schema: {
                tags,
                summary: 'Apaga acesso',
                security,
                params: idParams,
                response: { 200: messageResponse, ...denied },
            },
        },
        UsersController.remove,
    )
}
