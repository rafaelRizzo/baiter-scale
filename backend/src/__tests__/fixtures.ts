// Dados fictícios dos testes: três pessoas, lançamentos, uma escala e um acesso para cada uma.
import { randomBytes } from 'node:crypto'
import { db } from '../db/client'
import { DEFAULT_HOURS, DEFAULT_TYPES } from '../db/defaults'
import { businessHours, collaborators, entries, entryTypes, shifts, users } from '../db/schema'

const PEOPLE = [
    { name: 'Ana', color: '#CFE2F3', openingMinutes: 960, offDays: [0, 6] },
    { name: 'Bruno', color: '#FCE5CD', openingMinutes: 300, offDays: [0, 5] },
    { name: 'Carla', color: '#EAD1DC', openingMinutes: 0, offDays: [0, 6] },
]

// fora de ordem de data de propósito: o extrato precisa ordenar
const ENTRIES = [
    { person: 'Ana', date: '2026-12-12', symbol: 'I', note: 'motivo pessoal' },
    { person: 'Ana', date: '2026-12-05', symbol: 'FI', note: null },
    { person: 'Ana', date: '2027-01-09', symbol: 'FM', note: null },
    { person: 'Ana', date: '2026-12-20', symbol: null, note: 'a confirmar' },
    { person: 'Bruno', date: '2026-12-19', symbol: 'M', note: null },
]

export const loadFixtures = async () => {
    const types = db.insert(entryTypes).values(DEFAULT_TYPES).returning().all()
    db.insert(businessHours).values(DEFAULT_HOURS).run()
    const people = db.insert(collaborators).values(PEOPLE).returning().all()
    const idOf = (name: string) => people.find((p) => p.name === name)!.id

    ENTRIES.forEach(({ person, date, symbol, note }, index) => {
        const type = types.find((t) => t.symbol === symbol)
        db.insert(entries)
            .values({
                collaboratorId: idOf(person),
                date,
                typeId: type?.id ?? null,
                deltaMinutes: type?.minutes ?? 0,
                note,
                pending: !type,
                seq: index + 1,
            })
            .run()
    })
    db.insert(shifts)
        .values({ date: '2026-12-05', type: 'saturday', collaboratorId: idOf('Ana'), note: 'combinado com a equipe' })
        .run()

    const accounts = [
        { name: 'Administrador', login: 'admin', role: 'admin' as const, collaboratorId: null },
        ...people.map((p) => ({
            name: p.name,
            login: p.name.toLowerCase(),
            role: 'collaborator' as const,
            collaboratorId: p.id,
        })),
    ]
    const passwords = new Map<string, string>()
    for (const account of accounts) {
        const password = randomBytes(9).toString('base64url')
        const passwordHash = await Bun.password.hash(password)
        db.insert(users)
            .values({ ...account, passwordHash })
            .run()
        passwords.set(account.login, password)
    }
    return passwords
}
