// Controllers de acessos.
import { withErrorHandling } from '../../lib/errors'
import { idParams } from '../../schemas/common'
import { requireActor } from '../auth/auth.guard'
import { createUserSchema, updateUserSchema } from './users.schema'
import * as UsersService from './users.service'

export const list = withErrorHandling((_req, reply) =>
    reply.send({ success: true, message: 'Acessos', records: UsersService.listUsers() }),
)

export const create = withErrorHandling(async (req, reply) => {
    await UsersService.createUser(createUserSchema.parse(req.body))
    return reply.code(201).send({ success: true, message: 'Acesso criado' })
})

export const update = withErrorHandling(async (req, reply) => {
    const { id } = idParams.parse(req.params)
    await UsersService.updateUser(requireActor(req).id, id, updateUserSchema.parse(req.body))
    return reply.send({ success: true, message: 'Acesso atualizado' })
})

export const remove = withErrorHandling((req, reply) => {
    UsersService.deleteUser(requireActor(req).id, idParams.parse(req.params).id)
    return reply.send({ success: true, message: 'Acesso apagado' })
})
