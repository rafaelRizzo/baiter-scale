// Rotas da escala: todos veem, só o admin altera.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors, idParams, messageResponse } from '../../schemas/common'
import { adminOnly, authenticate } from '../auth/auth.guard'
import * as ShiftsController from './shifts.controller'
import {
    publicAvatarParams,
    publicLinkResponse,
    publicParams,
    publicSchedule,
    shiftBodySchema,
    shiftList,
} from './shifts.schema'

export async function shiftsRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>()
    const tags = ['Shifts']
    const security = [{ cookieAuth: [] }]
    const denied = { 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 409: errors[409] }

    router.get(
        '/',
        {
            onRequest: authenticate,
            schema: { tags, summary: 'Lista a escala', security, response: { 200: shiftList, 401: errors[401] } },
        },
        ShiftsController.list,
    )
    router.get(
        '/public-link',
        {
            onRequest: authenticate,
            schema: {
                tags,
                summary: 'Link da página pública',
                security,
                response: { 200: publicLinkResponse, 401: errors[401] },
            },
        },
        ShiftsController.publicLink,
    )
    router.post(
        '/public-link',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Gera outro link e invalida o anterior',
                security,
                response: { 200: publicLinkResponse, 401: errors[401], 403: errors[403] },
            },
        },
        ShiftsController.rotatePublicLink,
    )
    router.post(
        '/',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Cria escala',
                security,
                body: shiftBodySchema,
                response: { 201: messageResponse, ...denied },
            },
        },
        ShiftsController.create,
    )
    router.put(
        '/:id',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Altera escala',
                security,
                params: idParams,
                body: shiftBodySchema,
                response: { 200: messageResponse, ...denied },
            },
        },
        ShiftsController.update,
    )
    router.delete(
        '/:id',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Apaga escala',
                security,
                params: idParams,
                response: { 200: messageResponse, ...denied },
            },
        },
        ShiftsController.remove,
    )
}

// sem guard de propósito: o código no endereço é a chave
export async function publicScheduleRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().get(
        '/:token',
        {
            schema: {
                tags: ['Public'],
                summary: 'Escala sem login',
                params: publicParams,
                response: { 200: publicSchedule, 404: errors[404] },
            },
        },
        ShiftsController.publicSchedule,
    )
    app.withTypeProvider<ZodTypeProvider>().get(
        '/:token/avatars/:id',
        { schema: { tags: ['Public'], summary: 'Foto, sem login', params: publicAvatarParams } },
        ShiftsController.publicAvatar,
    )
}
