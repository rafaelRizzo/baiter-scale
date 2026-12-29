// Rotas de colaboradores: todos veem os saldos, só o admin altera.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors, idParams, messageResponse } from '../../schemas/common'
import { adminOnly, authenticate, superAdminOnly } from '../auth/auth.guard'
import * as CollaboratorsController from './collaborators.controller'
import { collaboratorList, createCollaboratorSchema, updateCollaboratorSchema } from './collaborators.schema'
import { AVATAR_MAX_BYTES } from './collaborators.service'

export async function collaboratorsRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>()
    const tags = ['Collaborators']
    const security = [{ cookieAuth: [] }]
    const denied = { 400: errors[400], 401: errors[401], 403: errors[403], 409: errors[409] }

    router.get(
        '/',
        {
            onRequest: authenticate,
            schema: {
                tags,
                summary: 'Lista com saldos',
                security,
                response: { 200: collaboratorList, 401: errors[401] },
            },
        },
        CollaboratorsController.list,
    )
    router.post(
        '/',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Cria colaborador',
                security,
                body: createCollaboratorSchema,
                response: { 201: messageResponse, ...denied },
            },
        },
        CollaboratorsController.create,
    )
    router.patch(
        '/:id',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Altera colaborador',
                security,
                params: idParams,
                body: updateCollaboratorSchema,
                response: { 200: messageResponse, 404: errors[404], ...denied },
            },
        },
        CollaboratorsController.update,
    )

    router.delete(
        '/:id',
        {
            onRequest: superAdminOnly,
            schema: {
                tags,
                summary: 'Apaga colaborador e o histórico dele',
                security,
                params: idParams,
                response: { 200: messageResponse, 404: errors[404], ...denied },
            },
        },
        CollaboratorsController.remove,
    )

    // a imagem vem crua no corpo (sem multipart); o parser vale só dentro deste plugin
    app.addContentTypeParser(['image/jpeg', 'image/png'], { parseAs: 'buffer' }, (_req, body, done) => done(null, body))

    router.put(
        '/:id/avatar',
        {
            onRequest: adminOnly,
            bodyLimit: AVATAR_MAX_BYTES,
            schema: {
                tags,
                summary: 'Envia foto (JPG ou PNG, até 10 MB)',
                security,
                params: idParams,
                response: { 200: messageResponse, 404: errors[404], ...denied },
            },
        },
        CollaboratorsController.uploadAvatar,
    )
    router.get(
        '/:id/avatar',
        { onRequest: authenticate, schema: { tags, summary: 'Foto', security, params: idParams } },
        CollaboratorsController.avatar,
    )
    router.delete(
        '/:id/avatar',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Remove foto',
                security,
                params: idParams,
                response: { 200: messageResponse, ...denied },
            },
        },
        CollaboratorsController.removeAvatar,
    )
}
