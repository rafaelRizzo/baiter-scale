// Tabelas do sistema. Tempo sempre em minutos inteiros e datas como texto YYYY-MM-DD.
import { blob, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const ROLES = ['super_admin', 'admin', 'collaborator'] as const
export const STATUSES = ['active', 'inactive'] as const
export const SHIFT_TYPES = ['saturday', 'holiday', 'custom', 'on_call'] as const
export const DAY_KINDS = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
    'holiday',
] as const

const id = () =>
    text('id')
        .primaryKey()
        .$defaultFn(() => Bun.randomUUIDv7())

const timestamps = {
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
        .notNull()
        .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
        .notNull()
        .$defaultFn(() => new Date())
        .$onUpdate(() => new Date()),
}

// Quem tem saldo de folga. O saldo não é coluna: é o inicial mais a soma do extrato.
export const collaborators = sqliteTable('collaborators', {
    id: id(),
    name: text('name').notNull().unique(),
    color: text('color').notNull(),
    openingMinutes: integer('opening_minutes').notNull().default(0),
    status: text('status', { enum: STATUSES }).notNull().default('active'),
    // folga fixa da semana, 0 = domingo
    offDays: text('off_days', { mode: 'json' }).$type<number[]>().notNull().default([]),
    ...timestamps,
})

export const users = sqliteTable('users', {
    id: id(),
    name: text('name').notNull(),
    login: text('login').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ROLES }).notNull().default('collaborator'),
    collaboratorId: text('collaborator_id').references(() => collaborators.id, { onDelete: 'restrict' }),
    ...timestamps,
})

// Sessão que renova a cada uso; só a impressão digital do código fica no banco.
export const sessions = sqliteTable('sessions', {
    tokenHash: text('token_hash').primaryKey(),
    userId: text('user_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

export const entryTypes = sqliteTable('entry_types', {
    id: id(),
    symbol: text('symbol').notNull().unique(),
    description: text('description').notNull(),
    // nulo: tipo manual, o valor é digitado no lançamento
    minutes: integer('minutes'),
    ...timestamps,
})

export const entries = sqliteTable(
    'entries',
    {
        id: id(),
        collaboratorId: text('collaborator_id')
            .notNull()
            .references(() => collaborators.id, { onDelete: 'restrict' }),
        date: text('date').notNull(),
        typeId: text('type_id').references(() => entryTypes.id, { onDelete: 'restrict' }),
        // gravado no lançamento: mudar o tipo depois não altera o histórico
        // HH:MM; só em lançamento parcial, os dois juntos
        startsAt: text('starts_at'),
        endsAt: text('ends_at'),
        deltaMinutes: integer('delta_minutes').notNull().default(0),
        note: text('note'),
        pending: integer('pending', { mode: 'boolean' }).notNull().default(false),
        seq: integer('seq').notNull().unique(),
        authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
        ...timestamps,
    },
    (t) => [index('entries_collaborator_date_idx').on(t.collaboratorId, t.date, t.seq)],
)

export const shifts = sqliteTable(
    'shifts',
    {
        id: id(),
        date: text('date').notNull(),
        type: text('type', { enum: SHIFT_TYPES }).notNull(),
        collaboratorId: text('collaborator_id')
            .notNull()
            .references(() => collaborators.id, { onDelete: 'restrict' }),
        note: text('note'),
        // só no sobre aviso: o horário é registro, não passa pelo banco de horas
        startsAt: text('starts_at'),
        endsAt: text('ends_at'),
        ...timestamps,
    },
    (t) => [uniqueIndex('shifts_date_collaborator_idx').on(t.date, t.collaboratorId)],
)

export const businessHours = sqliteTable('business_hours', {
    day: text('day', { enum: DAY_KINDS }).primaryKey(),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
})

// Expediente de uma data específica, por cima do horário da semana. Os dois nulos: sem atendimento no dia.
export const dayHours = sqliteTable('day_hours', {
    date: text('date').primaryKey(),
    startsAt: text('starts_at'),
    endsAt: text('ends_at'),
})

// Endereço secreto da página pública da escala (uma linha só; trocar apaga o anterior).
export const publicLink = sqliteTable('public_link', {
    token: text('token').primaryKey(),
})

// Foto de perfil, no próprio banco: o backup continua sendo um arquivo só.
export const avatars = sqliteTable('avatars', {
    collaboratorId: text('collaborator_id')
        .primaryKey()
        .references(() => collaborators.id, { onDelete: 'cascade' }),
    mime: text('mime').notNull(),
    data: blob('data', { mode: 'buffer' }).notNull(),
    updatedAt: integer('updated_at').notNull(),
})

// Feriados sincronizados uma vez por dia. Um por data: nomes no mesmo dia são juntados.
export const holidays = sqliteTable('holidays', {
    date: text('date').primaryKey(),
    name: text('name').notNull(),
    scope: text('scope', { enum: ['national', 'state', 'municipal'] }).notNull(),
})
