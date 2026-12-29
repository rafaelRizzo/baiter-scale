// Feriados para o calendário: qualquer usuário logado lê.
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { errors } from '../../schemas/common'
import { authenticate } from '../auth/auth.guard'
import { holidayList } from './holidays.schema'
import { listHolidays } from './holidays.service'

export async function holidaysRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().get(
        '/',
        {
            onRequest: authenticate,
            schema: {
                tags: ['Holidays'],
                summary: 'Feriados',
                security: [{ cookieAuth: [] }],
                response: { 200: holidayList, 401: errors[401] },
            },
        },
        async () => ({ success: true, message: 'Feriados', records: listHolidays() }),
    )
}
