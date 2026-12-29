// Aplica as migrations pendentes.
import { resolve } from 'node:path'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'
import { db } from './client'

export const runMigrations = () => migrate(db, { migrationsFolder: resolve(import.meta.dirname, '../../drizzle') })

if (import.meta.main) runMigrations()
