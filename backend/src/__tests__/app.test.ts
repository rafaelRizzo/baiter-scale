// Saldos e regras de acesso, com banco em memória e dados fictícios.
import { beforeAll, describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { eq } from 'drizzle-orm'
import { buildApp } from '../app'
import { db } from '../db/client'
import { runMigrations } from '../db/migrate'
import { collaborators, entries, entryTypes, shifts, users } from '../db/schema'
import { env } from '../lib/env'
import { listCollaborators } from '../modules/collaborators/collaborators.service'
import { entryBodySchema } from '../modules/entries/entries.schema'
import { getSettings, saveHours } from '../modules/settings/settings.service'
import { listTimeOff } from '../modules/shifts/shifts.service'
import { loadFixtures } from './fixtures'

const app = await buildApp()
let passwords: Map<string, string>
let adminSession: Record<string, string>
let superSession: Record<string, string>

beforeAll(async () => {
    runMigrations()
    passwords = await loadFixtures()
})

// outro endereço quando a suíte já gastou o limite de tentativas do padrão
const cookieFor = async (login: string, remoteAddress?: string) => {
    const res = await app.inject({
        remoteAddress,
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { login, password: passwords.get(login) },
    })
    expect(res.statusCode).toBe(200)
    return { session: res.cookies[0]!.value }
}

const personId = (name: string) => db.select().from(collaborators).where(eq(collaborators.name, name)).get()!.id

describe('saldos', () => {
    test('hoje ignora o futuro; previsto soma tudo; pendente não conta', () => {
        const totals = Object.fromEntries(
            listCollaborators('2026-12-28').map((c) => [
                c.name,
                [c.currentMinutes, c.projectedMinutes, c.pendingCount],
            ]),
        )
        expect(totals).toEqual({ Ana: [1200, 1560, 1], Bruno: [60, 60, 0], Carla: [0, 0, 0] })
    })

    test('extrato acumula na ordem das datas', async () => {
        const url = `/api/v1/entries?collaboratorId=${personId('Ana')}`
        const res = await app.inject({ url, cookies: await cookieFor('ana', '10.0.0.8') })
        const lines = res
            .json()
            .records.map((e: { date: string; balanceMinutes: number }) => [e.date, e.balanceMinutes])
        expect(lines).toEqual([
            ['2026-12-05', 1680],
            ['2026-12-12', 1200],
            ['2026-12-20', 1200],
            ['2027-01-09', 1560],
        ])
    })
})

describe('acesso', () => {
    test('sem sessão é 401', async () => {
        const res = await app.inject({ url: '/api/v1/collaborators' })
        expect(res.statusCode).toBe(401)
    })

    test('senha errada é 401', async () => {
        const res = await app.inject({
            method: 'POST',
            url: '/api/v1/auth/login',
            payload: { login: 'ana', password: 'errada' },
        })
        expect(res.statusCode).toBe(401)
    })

    test('colaborador vê o próprio extrato, não o alheio, e não escreve', async () => {
        const cookies = await cookieFor('ana')
        const own = await app.inject({ url: `/api/v1/entries?collaboratorId=${personId('Ana')}`, cookies })
        expect(own.statusCode).toBe(200)
        expect(own.json().records).toHaveLength(4)

        const other = await app.inject({ url: `/api/v1/entries?collaboratorId=${personId('Bruno')}`, cookies })
        expect(other.statusCode).toBe(404)

        const write = await app.inject({
            method: 'POST',
            url: '/api/v1/entries',
            cookies,
            payload: { collaboratorId: personId('Ana'), date: '2026-12-28', typeId: null },
        })
        expect(write.statusCode).toBe(403)
        expect((await app.inject({ url: '/api/v1/users', cookies })).statusCode).toBe(403)
    })

    test('admin lança, o saldo muda, e ajuste manual exige observação', async () => {
        const cookies = await cookieFor('admin')
        const { types } = (await app.inject({ url: '/api/v1/settings', cookies })).json()
        const type = (symbol: string) => types.find((t: { symbol: string }) => t.symbol === symbol).id
        const collaboratorId = personId('Ana')
        const post = (payload: object) => app.inject({ method: 'POST', url: '/api/v1/entries', cookies, payload })

        const bad = await post({ collaboratorId, date: '2026-12-28', typeId: type('S'), minutes: 60 })
        expect(bad.statusCode).toBe(400)

        const good = await post({ collaboratorId, date: '2026-12-28', typeId: type('M') })
        expect(good.statusCode).toBe(201)
        const ana = listCollaborators('2026-12-28').find((c) => c.name === 'Ana')!
        expect(ana.currentMinutes).toBe(960)
    })

    test('mesma pessoa duas vezes na data da escala é 409', async () => {
        const cookies = await cookieFor('admin')
        const payload = { date: '2027-03-06', type: 'saturday', collaboratorId: personId('Ana') }
        const send = () => app.inject({ method: 'POST', url: '/api/v1/shifts', cookies, payload })
        expect((await send()).statusCode).toBe(201)
        expect((await send()).statusCode).toBe(409)
    })

    test('sair invalida a sessão', async () => {
        const cookies = await cookieFor('carla')
        await app.inject({ method: 'POST', url: '/api/v1/auth/logout', cookies })
        expect((await app.inject({ url: '/api/v1/auth/me', cookies })).statusCode).toBe(401)
    })
})

describe('página pública', () => {
    test('abre sem login, sem observação nem saldo, e trocar o link derruba o antigo', async () => {
        const admin = await cookieFor('admin')
        const link = () => app.inject({ url: '/api/v1/shifts/public-link', cookies: admin })
        const { token } = (await link()).json()
        expect((await link()).json().token).toBe(token)

        const open = await app.inject({ url: `/api/v1/public/shifts/${token}` })
        expect(open.statusCode).toBe(200)
        expect(open.body).not.toMatch(/note|Minutes/)
        const ana = open.json().people.find((p: { name: string }) => p.name === 'Ana')
        expect(ana.offDays).toEqual([0, 6])

        const anaCookies = await cookieFor('ana')
        const denied = await app.inject({
            method: 'POST',
            url: '/api/v1/shifts/public-link',
            cookies: anaCookies,
        })
        expect(denied.statusCode).toBe(403)

        await app.inject({ method: 'POST', url: '/api/v1/shifts/public-link', cookies: admin })
        expect((await app.inject({ url: `/api/v1/public/shifts/${token}` })).statusCode).toBe(404)
    })

    test('mudar o nome não apaga a folga fixa', async () => {
        const cookies = await cookieFor('admin')
        const url = `/api/v1/collaborators/${personId('Bruno')}`
        const res = await app.inject({ method: 'PATCH', url, cookies, payload: { color: '#D9EAD3' } })
        expect(res.statusCode).toBe(200)
        expect(listCollaborators().find((c) => c.name === 'Bruno')!.offDays).toEqual([0, 5])
    })
})

describe('foto', () => {
    // um login só: o limite de tentativas vale para a suíte inteira
    let admin: { session: string }
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])
    const send = (cookies: { session: string }, payload: Buffer, type = 'image/png') =>
        app.inject({
            method: 'PUT',
            url: `/api/v1/collaborators/${personId('Ana')}/avatar`,
            cookies,
            payload,
            headers: { 'content-type': type },
        })

    test('admin envia e a lista aponta para ela; colaborador não envia', async () => {
        admin = await cookieFor('admin')
        adminSession = admin
        expect((await send(admin, png)).statusCode).toBe(200)
        const url = listCollaborators().find((c) => c.name === 'Ana')!.avatarUrl!
        const got = await app.inject({ url, cookies: admin })
        expect(got.headers['content-type']).toBe('image/png')
        expect(got.headers['cache-control']).toContain('immutable')
        expect(got.rawPayload.equals(png)).toBe(true)

        // no link público a foto sai sem login e com o mesmo cache
        const { token } = (await app.inject({ url: '/api/v1/shifts/public-link', cookies: admin })).json()
        const { people } = (await app.inject({ url: `/api/v1/public/shifts/${token}` })).json()
        const open = await app.inject({ url: people.find((p: { name: string }) => p.name === 'Ana').avatarUrl })
        expect(open.statusCode).toBe(200)
        expect(open.headers['cache-control']).toContain('immutable')
        expect((await app.inject({ url })).statusCode).toBe(401)
        expect((await send(await cookieFor('ana'), png)).statusCode).toBe(403)
    })

    test('recusa o que não é imagem e o que passa de 10 MB', async () => {
        expect((await send(admin, Buffer.from('<svg onload=alert(1)>'))).statusCode).toBe(400)
        expect((await send(admin, Buffer.alloc(10 * 1024 * 1024 + 1))).statusCode).toBe(413)
    })
})

describe('folga do banco no calendário', () => {
    test('sai só id, data, pessoa, horário e se foi parcial', () => {
        const rows = listTimeOff()
        expect(rows.length).toBeGreaterThan(0)
        expect(Object.keys(rows[0]!).sort()).toEqual(['collaboratorId', 'date', 'endsAt', 'half', 'id', 'startsAt'])
        expect(listTimeOff('2999-01-01')).toEqual([])
    })
})

describe('horários', () => {
    test('um por dia da semana; salvar substitui a lista', () => {
        expect(getSettings().hours).toHaveLength(7)
        saveHours({ hours: [{ day: 'sunday', startsAt: '09:00', endsAt: '12:00' }] })
        expect(getSettings().hours).toEqual([{ day: 'sunday', startsAt: '09:00', endsAt: '12:00' }])
    })
})

describe('lançamento parcial', () => {
    const body = {
        collaboratorId: '00000000-0000-4000-8000-000000000000',
        date: '2026-12-26',
        typeId: null,
        minutes: -60,
    }
    test('minutos precisam bater com o intervalo', () => {
        expect(entryBodySchema.safeParse({ ...body, startsAt: '14:00', endsAt: '15:00' }).success).toBe(true)
        expect(entryBodySchema.safeParse({ ...body, startsAt: '14:00', endsAt: '16:00' }).success).toBe(false)
        expect(entryBodySchema.safeParse({ ...body, startsAt: '15:00', endsAt: '14:00' }).success).toBe(false)
        expect(entryBodySchema.safeParse({ ...body, startsAt: '14:00' }).success).toBe(false)
    })
})

describe('expediente por data', () => {
    test('admin troca e desfaz; o link público acompanha', async () => {
        const cookies = adminSession
        const url = '/api/v1/settings/day-hours/2027-01-01'
        const put = (payload: object) => app.inject({ method: 'PUT', url, cookies, payload })
        const published = async () => {
            const link = await app.inject({ url: '/api/v1/shifts/public-link', cookies })
            return (await app.inject({ url: `/api/v1/public/shifts/${link.json().token}` })).json().dayHours
        }

        expect((await put({ startsAt: '09:00', endsAt: null })).statusCode).toBe(400)
        expect((await put({ startsAt: '12:00', endsAt: '09:00' })).statusCode).toBe(400)
        expect((await put({ startsAt: '09:00', endsAt: '12:00' })).statusCode).toBe(200)
        expect((await put({ startsAt: null, endsAt: null })).statusCode).toBe(200)
        expect(await published()).toEqual([{ date: '2027-01-01', startsAt: null, endsAt: null }])

        expect((await app.inject({ method: 'DELETE', url, cookies })).statusCode).toBe(200)
        expect(await published()).toEqual([])
    })
})

describe('sobre aviso', () => {
    test('guarda o horário sem mexer no banco de horas', async () => {
        const collaboratorId = personId('Ana')
        const before = db.select().from(entries).all().length
        const body = { date: '2030-03-06', type: 'on_call', collaboratorId, startsAt: '12:00', endsAt: '18:00' }
        const post = (payload: object) =>
            app.inject({ method: 'POST', url: '/api/v1/shifts', cookies: adminSession, payload })

        expect((await post({ ...body, endsAt: undefined })).statusCode).toBe(400)
        expect((await post(body)).statusCode).toBeLessThan(300)

        const list = (await app.inject({ url: '/api/v1/shifts', cookies: adminSession })).json()
        const saved = list.records.find((s: { date: string }) => s.date === body.date)
        expect(saved.ranges).toEqual([{ startsAt: '12:00', endsAt: '18:00' }])
        expect(db.select().from(entries).all().length).toBe(before)
    })
})

describe('editar sobre aviso', () => {
    test('dividido, ninguém sai do intervalo do dia', async () => {
        const date = '2030-04-10'
        const post = (name: string, startsAt: string, endsAt: string) =>
            app.inject({
                method: 'POST',
                url: '/api/v1/shifts',
                cookies: adminSession,
                payload: { date, type: 'on_call', collaboratorId: personId(name), startsAt, endsAt },
            })
        await post('Carla', '12:00', '15:00')
        await post('Ana', '15:00', '18:00')
        const id = db.select().from(shifts).where(eq(shifts.date, date)).all()[0]!.id
        const collaboratorId = db.select().from(shifts).where(eq(shifts.id, id)).get()!.collaboratorId
        const put = async (startsAt: string, endsAt: string) =>
            (
                await app.inject({
                    method: 'PUT',
                    url: `/api/v1/shifts/${id}`,
                    cookies: adminSession,
                    payload: { date, type: 'on_call', collaboratorId, startsAt, endsAt },
                })
            ).statusCode
        expect(await put('11:00', '15:00')).toBe(400)
        expect(await put('12:00', '19:00')).toBe(400)
        expect(await put('13:00', '16:00')).toBe(200)
    })
})

describe('foto no link público', () => {
    test('sai só com o link válido', async () => {
        const link = await app.inject({ url: '/api/v1/shifts/public-link', cookies: adminSession })
        const base = `/api/v1/public/shifts/${link.json().token}`
        const people = (await app.inject({ url: base })).json().people
        const ana = people.find((p: { name: string }) => p.name === 'Ana')

        const photo = await app.inject({ url: ana.avatarUrl })
        expect(photo.statusCode).toBe(200)
        expect(photo.headers['content-type']).toBe('image/png')

        const wrong = ana.avatarUrl.replace(link.json().token, 'errado')
        expect((await app.inject({ url: wrong })).statusCode).toBe(404)
    })
})

describe('primeiro acesso e papéis', () => {
    const body = { code: 'codigo-de-teste', name: 'Chefe', login: 'chefe', password: 'senha-do-chefe' }
    const send = (payload: object) => app.inject({ method: 'POST', url: '/api/v1/auth/setup', payload })
    const needsSetup = async () => (await app.inject({ url: '/api/v1/auth/setup' })).json().needsSetup

    test('código errado, vazio ou não definido não cria nada', async () => {
        // só há administradores (banco antigo): o primeiro acesso continua pendente
        expect(await needsSetup()).toBe(true)
        expect((await send({ ...body, code: 'codigo-errado' })).statusCode).toBe(403)
        expect((await send({ ...body, code: '' })).statusCode).toBe(400)
        const code = env.SETUP_CODE
        env.SETUP_CODE = undefined
        expect((await send(body)).statusCode).toBe(403)
        env.SETUP_CODE = code
        expect(await needsSetup()).toBe(true)
    })

    test('super admin cuida dos acessos e vê qualquer extrato; administrador não vê acessos', async () => {
        const created = await send(body)
        expect(created.statusCode).toBe(201)
        expect(await needsSetup()).toBe(false)
        expect((await send({ ...body, login: 'outro' })).statusCode).toBe(409)

        const cookies = { session: created.cookies[0]!.value }
        superSession = cookies
        const users_ = await app.inject({ url: '/api/v1/users', cookies })
        expect(users_.statusCode).toBe(200)
        const url = `/api/v1/entries?collaboratorId=${personId('Bruno')}`
        expect((await app.inject({ url, cookies })).statusCode).toBe(200)
        expect((await app.inject({ url: '/api/v1/users', cookies: adminSession })).statusCode).toBe(403)

        const ana = users_.json().records.find((u: { login: string }) => u.login === 'ana')
        const { id, ...data } = ana
        const update = { method: 'PUT' as const, url: `/api/v1/users/${id}`, cookies }
        expect((await app.inject({ ...update, payload: { ...data, role: 'admin' } })).statusCode).toBe(200)
        expect(db.select().from(users).where(eq(users.id, id)).get()!.role).toBe('admin')
    })
})

describe('revisão de segurança', () => {
    test('a própria senha não muda pela tela de acessos', async () => {
        const list = await app.inject({ url: '/api/v1/users', cookies: superSession })
        const { id, ...data } = list.json().records.find((u: { login: string }) => u.login === 'chefe')
        const put = (payload: object) =>
            app.inject({ method: 'PUT', url: `/api/v1/users/${id}`, cookies: superSession, payload })
        expect((await put({ ...data, password: 'outra-senha-longa' })).statusCode).toBe(409)
        expect((await put(data)).statusCode).toBe(200)
    })

    test('observação da escala só sai para administrador', async () => {
        const date = '2031-01-04'
        const payload = { date, type: 'saturday', collaboratorId: personId('Ana'), note: 'motivo pessoal' }
        await app.inject({ method: 'POST', url: '/api/v1/shifts', cookies: adminSession, payload })
        const note = async (cookies: Record<string, string>) =>
            (await app.inject({ url: '/api/v1/shifts', cookies }))
                .json()
                .records.find((s: { date: string }) => s.date === date).note
        expect(await note(adminSession)).toBe('motivo pessoal')
        expect(await note(await cookieFor('carla', '10.0.0.9'))).toBeNull()
    })

    test('só o proxy interno informa o IP do cliente', async () => {
        env.TRUST_PROXY = true
        const proxied = await buildApp()
        env.TRUST_PROXY = false
        proxied.get('/ip', async (req) => req.ip)
        const ipFrom = async (remoteAddress: string, forwarded: string) =>
            (await proxied.inject({ url: '/ip', remoteAddress, headers: { 'x-forwarded-for': forwarded } })).body
        expect(await ipFrom('172.20.0.2', '6.6.6.6, 203.0.113.9')).toBe('203.0.113.9')
        expect(await ipFrom('198.51.100.7', '6.6.6.6')).toBe('198.51.100.7')
        await proxied.close()
    })
})

// só com o site compilado (frontend/dist)
const assets = `${import.meta.dirname}/../../../frontend/dist/assets`

describe.skipIf(!existsSync(assets))('cache do site', () => {
    test('arquivo com impressão digital no nome fica guardado; a página é conferida a cada visita', async () => {
        const cache = async (url: string) => (await app.inject({ url })).headers['cache-control']
        expect(await cache(`/assets/${readdirSync(assets)[0]}`)).toContain('immutable')
        for (const url of ['/', '/escala', '/theme.js', '/assets/nao-existe.js']) {
            expect(await cache(url)).toBe('public, max-age=0')
        }
    })

    test('arquivos e listas vão compactados e voltam iguais', async () => {
        const name = readdirSync(assets).find((f) => f.startsWith('index-') && f.endsWith('.js'))!
        const file = await app.inject({ url: `/assets/${name}`, headers: { 'accept-encoding': 'br' } })
        expect(file.headers['content-encoding']).toBe('br')
        expect(brotliDecompressSync(file.rawPayload).equals(readFileSync(`${assets}/${name}`))).toBe(true)

        const list = await app.inject({
            url: '/api/v1/shifts',
            cookies: adminSession,
            headers: { 'accept-encoding': 'gzip' },
        })
        expect(list.headers['content-encoding']).toBe('gzip')
        expect(JSON.parse(gunzipSync(list.rawPayload).toString()).success).toBe(true)
    })
})

describe('limites de tamanho', () => {
    test('texto ou lista acima do teto é recusado', async () => {
        const post = async (url: string, payload: object) =>
            (await app.inject({ method: 'POST', url, cookies: adminSession, payload })).statusCode
        const person = { name: 'x'.repeat(81), color: '#000000', openingMinutes: 0 }
        expect(await post('/api/v1/collaborators', person)).toBe(400)
        const entry = { collaboratorId: personId('Ana'), date: '2026-12-28', typeId: null, note: 'x'.repeat(501) }
        expect(await post('/api/v1/entries', entry)).toBe(400)
        const hour = { day: 'sunday', startsAt: '09:00', endsAt: '12:00' }
        const hours = { method: 'PUT' as const, url: '/api/v1/settings/hours', cookies: adminSession }
        expect((await app.inject({ ...hours, payload: { hours: Array(8).fill(hour) } })).statusCode).toBe(400)
    })
})

describe('mensagens de erro', () => {
    test('vêm em português, sem termo técnico', async () => {
        const payload = { name: 'x'.repeat(81), color: '#000000', openingMinutes: 200_000 }
        const res = await app.inject({ method: 'POST', url: '/api/v1/collaborators', cookies: adminSession, payload })
        expect(res.json().errors.map((e: { message: string }) => e.message)).toEqual([
            'Máximo de 80 caracteres',
            'Valor alto demais',
        ])
    })
})

describe('apagar colaborador', () => {
    test('só o super admin; leva o histórico e o acesso junto', async () => {
        const id = personId('Bruno')
        const remove = async (cookies: Record<string, string>) =>
            (await app.inject({ method: 'DELETE', url: `/api/v1/collaborators/${id}`, cookies })).statusCode
        expect(await remove(adminSession)).toBe(403)
        expect(await remove(superSession)).toBe(200)
        expect(await remove(superSession)).toBe(404)
        expect(db.select().from(entries).where(eq(entries.collaboratorId, id)).all()).toEqual([])
        expect(db.select().from(users).where(eq(users.login, 'bruno')).get()).toBeUndefined()
    })
})

describe('apagar escala', () => {
    test('leva junto só as horas ganhas por ela', async () => {
        const date = '2030-05-01'
        const ana = personId('Ana')
        const carla = personId('Carla')
        const typeId = (symbol: string) => db.select().from(entryTypes).where(eq(entryTypes.symbol, symbol)).get()!.id
        const call = (method: 'POST' | 'DELETE', url: string, payload?: object) =>
            app.inject({ method, url, cookies: adminSession, payload })
        const launch = (collaboratorId: string, symbol: string, extra: object = {}) =>
            call('POST', '/api/v1/entries', { collaboratorId, date, typeId: typeId(symbol), ...extra })
        const remove = async (type: string) => {
            await call('POST', '/api/v1/shifts', {
                date,
                type,
                collaboratorId: ana,
                startsAt: '08:00',
                endsAt: '09:00',
            })
            const { id } = db.select().from(shifts).where(eq(shifts.date, date)).get()!
            expect((await call('DELETE', `/api/v1/shifts/${id}`)).statusCode).toBe(200)
        }
        const left = () => db.select().from(entries).where(eq(entries.date, date)).all()

        await launch(ana, 'FI')
        await launch(ana, 'S', { minutes: 60, startsAt: '08:00', endsAt: '09:00' })
        await launch(ana, 'S', { minutes: 30, note: 'ajuste' })
        await launch(ana, 'M')
        await launch(carla, 'FI')

        await remove('on_call')
        expect(left()).toHaveLength(5)
        await remove('holiday')
        expect(left().map((e) => [e.collaboratorId, e.deltaMinutes])).toEqual([
            [ana, 30],
            [ana, -240],
            [carla, 720],
        ])
    })
})
