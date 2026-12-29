// Logger único (pino). Segredos nunca vão para o log.
import pino from 'pino'
import { env } from './env'

export const logger = pino({
    enabled: env.LOG_ENABLED,
    redact: ['req.headers.cookie', 'password', '*.password'],
})
