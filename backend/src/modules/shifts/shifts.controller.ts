// Controllers da escala.
import { withErrorHandling } from '../../lib/errors'
import { idParams } from '../../schemas/common'
import { isAdmin, requireActor } from '../auth/auth.guard'
import { publicAvatarParams, publicParams, shiftBodySchema } from './shifts.schema'
import * as ShiftsService from './shifts.service'

export const list = withErrorHandling((req, reply) =>
    reply.send({
        success: true,
        message: 'Escala',
        records: ShiftsService.listShifts(isAdmin(requireActor(req))),
        timeOff: ShiftsService.listTimeOff(),
    }),
)

export const create = withErrorHandling((req, reply) => {
    ShiftsService.createShift(shiftBodySchema.parse(req.body))
    return reply.code(201).send({ success: true, message: 'Escala criada' })
})

export const update = withErrorHandling((req, reply) => {
    const { id } = idParams.parse(req.params)
    ShiftsService.updateShift(id, shiftBodySchema.parse(req.body))
    return reply.send({ success: true, message: 'Escala atualizada' })
})

export const remove = withErrorHandling((req, reply) => {
    ShiftsService.deleteShift(idParams.parse(req.params).id)
    return reply.send({ success: true, message: 'Escala apagada' })
})

export const publicLink = withErrorHandling((_req, reply) =>
    reply.send({ success: true, message: 'Link público', token: ShiftsService.getPublicLink() }),
)

export const rotatePublicLink = withErrorHandling((_req, reply) =>
    reply.send({ success: true, message: 'Novo link gerado', token: ShiftsService.rotatePublicLink() }),
)

export const publicSchedule = withErrorHandling((req, reply) => {
    const { token } = publicParams.parse(req.params)
    return reply.send({ success: true, message: 'Escala', ...ShiftsService.publicSchedule(token) })
})

export const publicAvatar = withErrorHandling((req, reply) => {
    const { token, id } = publicAvatarParams.parse(req.params)
    const { mime, data } = ShiftsService.publicAvatar(token, id)
    return reply.header('cache-control', 'private, max-age=31536000, immutable').type(mime).send(data)
})
