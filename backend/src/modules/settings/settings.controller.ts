// Controllers da configuração.
import { withErrorHandling } from '../../lib/errors'
import { idParams } from '../../schemas/common'
import { dayHoursBodySchema, dayHoursParams, entryTypeBodySchema, hoursBodySchema } from './settings.schema'
import * as SettingsService from './settings.service'

export const get = withErrorHandling((_req, reply) =>
    reply.send({ success: true, message: 'Configuração', ...SettingsService.getSettings() }),
)

export const createType = withErrorHandling((req, reply) => {
    SettingsService.createEntryType(entryTypeBodySchema.parse(req.body))
    return reply.code(201).send({ success: true, message: 'Tipo criado' })
})

export const updateType = withErrorHandling((req, reply) => {
    const { id } = idParams.parse(req.params)
    SettingsService.updateEntryType(id, entryTypeBodySchema.parse(req.body))
    return reply.send({ success: true, message: 'Tipo atualizado' })
})

export const saveHours = withErrorHandling((req, reply) => {
    SettingsService.saveHours(hoursBodySchema.parse(req.body))
    return reply.send({ success: true, message: 'Horários salvos' })
})

export const saveDayHours = withErrorHandling((req, reply) => {
    const { date } = dayHoursParams.parse(req.params)
    SettingsService.saveDayHours(date, dayHoursBodySchema.parse(req.body))
    return reply.send({ success: true, message: 'Horário do dia salvo' })
})

export const clearDayHours = withErrorHandling((req, reply) => {
    SettingsService.clearDayHours(dayHoursParams.parse(req.params).date)
    return reply.send({ success: true, message: 'Horário do dia removido' })
})
