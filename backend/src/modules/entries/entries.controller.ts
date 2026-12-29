// Controllers do extrato.
import { withErrorHandling } from '../../lib/errors'
import { idParams } from '../../schemas/common'
import { requireActor } from '../auth/auth.guard'
import { entriesQuery, entryBodySchema } from './entries.schema'
import * as EntriesService from './entries.service'

export const list = withErrorHandling((req, reply) => {
    const { collaboratorId } = entriesQuery.parse(req.query)
    const statement = EntriesService.listEntries(requireActor(req), collaboratorId)
    return reply.send({ success: true, message: 'Extrato', ...statement })
})

export const create = withErrorHandling((req, reply) => {
    EntriesService.createEntry(entryBodySchema.parse(req.body), requireActor(req).id)
    return reply.code(201).send({ success: true, message: 'Lançamento criado' })
})

export const update = withErrorHandling((req, reply) => {
    const { id } = idParams.parse(req.params)
    EntriesService.updateEntry(id, entryBodySchema.parse(req.body))
    return reply.send({ success: true, message: 'Lançamento atualizado' })
})

export const remove = withErrorHandling((req, reply) => {
    EntriesService.deleteEntry(idParams.parse(req.params).id)
    return reply.send({ success: true, message: 'Lançamento apagado' })
})
