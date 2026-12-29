// Gera o SQL das migrations a partir do schema.
import { defineConfig } from 'drizzle-kit'

export default defineConfig({ out: './drizzle', schema: './src/db/schema.ts', dialect: 'sqlite', strict: true })
