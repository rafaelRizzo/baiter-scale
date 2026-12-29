// Sobe a API.
import { buildApp } from './app'
import { env } from './lib/env'
import { logger } from './lib/logger'
import { syncHolidays } from './modules/holidays/holidays.service'

const app = await buildApp()

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => void app.close().then(() => process.exit(0)))
}

try {
    await app.listen({ port: env.PORT, host: env.HOST })
} catch (error) {
    logger.error({ event: 'server.listen_failed', err: error })
    process.exit(1)
}

// fora do buildApp para os testes não saírem na internet; não segura a subida da API
const sync = () => syncHolidays().catch((err) => logger.error({ event: 'holidays.sync_crashed', err }))
void sync()
setInterval(sync, 24 * 60 * 60 * 1000).unref()
