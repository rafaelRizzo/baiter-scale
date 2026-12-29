// Conexão única com o SQLite (driver do Bun, síncrono).
import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { env } from '../lib/env'
import * as schema from './schema'

if (env.DATABASE_PATH !== ':memory:') mkdirSync(dirname(env.DATABASE_PATH), { recursive: true })

const sqlite = new Database(env.DATABASE_PATH, { create: true })
sqlite.run('PRAGMA foreign_keys = ON')
sqlite.run('PRAGMA journal_mode = WAL')
sqlite.run('PRAGMA busy_timeout = 5000')

export const db = drizzle(sqlite, { schema })
