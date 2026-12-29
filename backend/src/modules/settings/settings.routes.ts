// Rotas da configuração: todos leem, só o admin altera.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors, idParams, messageResponse } from '../../schemas/common'
import { adminOnly, authenticate } from '../auth/auth.guard'
import * as SettingsController from './settings.controller'
import {
    dayHoursBodySchema,
    dayHoursParams,
    entryTypeBodySchema,
    hoursBodySchema,
    settingsResponse,
} from './settings.schema'

export async function settingsRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>()
    const tags = ['Settings']
    const security = [{ cookieAuth: [] }]
    const denied = { 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 409: errors[409] }

    router.get(
        '/',
        {
            onRequest: authenticate,
            schema: {
                tags,
                summary: 'Tipos e horários',
                security,
                response: { 200: settingsResponse, 401: errors[401] },
            },
        },
        SettingsController.get,
    )
    router.post(
        '/entry-types',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Cria tipo',
                security,
                body: entryTypeBodySchema,
                response: { 201: messageResponse, ...denied },
            },
        },
        SettingsController.createType,
    )
    router.put(
        '/entry-types/:id',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Altera tipo',
                security,
                params: idParams,
                body: entryTypeBodySchema,
                response: { 200: messageResponse, ...denied },
            },
        },
        SettingsController.updateType,
    )
    router.put(
        '/hours',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Salva os horários da semana',
                security,
                body: hoursBodySchema,
                response: { 200: messageResponse, ...denied },
            },
        },
        SettingsController.saveHours,
    )
    router.put(
        '/day-hours/:date',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Troca o horário de uma data',
                security,
                params: dayHoursParams,
                body: dayHoursBodySchema,
                response: { 200: messageResponse, ...denied },
            },
        },
        SettingsController.saveDayHours,
    )
    router.delete(
        '/day-hours/:date',
        {
            onRequest: adminOnly,
            schema: {
                tags,
                summary: 'Volta a data ao horário da semana',
                security,
                params: dayHoursParams,
                response: { 200: messageResponse, ...denied },
            },
        },
        SettingsController.clearDayHours,
    )
}
