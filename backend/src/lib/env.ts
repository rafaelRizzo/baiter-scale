// Variáveis de ambiente validadas no boot: nenhum outro arquivo lê process.env.
import { resolve } from 'node:path'
import { z } from 'zod'

const schema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(3333),
    HOST: z.string().default('127.0.0.1'),
    DATABASE_PATH: z
        .string()
        .optional()
        .transform((v) => v || resolve(import.meta.dirname, '../../data/app.db')),
    COOKIE_SECURE: z
        .enum(['true', 'false'])
        .default('false')
        .transform((v) => v === 'true'),
    // true atrás de proxy na rede interna: o IP do cliente passa a vir do X-Forwarded-For
    TRUST_PROXY: z
        .enum(['true', 'false'])
        .default('false')
        .transform((v) => v === 'true'),
    // código pedido na tela de primeiro acesso; vazio ou curto demais deixa a tela bloqueada
    SETUP_CODE: z
        .string()
        .optional()
        .transform((v) => (v && v.length >= 8 ? v : undefined)),
    LOG_ENABLED: z
        .enum(['true', 'false'])
        .default('true')
        .transform((v) => v === 'true'),
})

export const env = schema.parse(process.env)
