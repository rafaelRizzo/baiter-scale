// Controllers de colaboradores.
import { withErrorHandling } from '../../lib/errors'
import { idParams } from '../../schemas/common'
import { createCollaboratorSchema, updateCollaboratorSchema } from './collaborators.schema'
import * as CollaboratorsService from './collaborators.service'

export const list = withErrorHandling((_req, reply) =>
    reply.send({ success: true, message: 'Colaboradores', records: CollaboratorsService.listCollaborators() }),
)

export const create = withErrorHandling((req, reply) => {
    CollaboratorsService.createCollaborator(createCollaboratorSchema.parse(req.body))
    return reply.code(201).send({ success: true, message: 'Colaborador criado' })
})

export const update = withErrorHandling((req, reply) => {
    const { id } = idParams.parse(req.params)
    CollaboratorsService.updateCollaborator(id, updateCollaboratorSchema.parse(req.body))
    return reply.send({ success: true, message: 'Colaborador atualizado' })
})

export const remove = withErrorHandling((req, reply) => {
    CollaboratorsService.deleteCollaborator(idParams.parse(req.params).id)
    return reply.send({ success: true, message: 'Colaborador apagado' })
})

export const uploadAvatar = withErrorHandling((req, reply) => {
    CollaboratorsService.saveAvatar(idParams.parse(req.params).id, req.body)
    return reply.send({ success: true, message: 'Foto salva' })
})

export const avatar = withErrorHandling((req, reply) => {
    const { mime, data } = CollaboratorsService.requireAvatar(idParams.parse(req.params).id)
    // o endereço muda a cada troca (?v=), então o navegador pode guardar
    return reply.header('cache-control', 'private, max-age=31536000, immutable').type(mime).send(data)
})

export const removeAvatar = withErrorHandling((req, reply) => {
    CollaboratorsService.deleteAvatar(idParams.parse(req.params).id)
    return reply.send({ success: true, message: 'Foto removida' })
})
