// Junção das listas de feriados e o que sobra quando a API falha.
import { describe, expect, test } from 'bun:test'
import { runMigrations } from '../db/migrate'
import { listHolidays, mergeHolidays, syncHolidays } from '../modules/holidays/holidays.service'

describe('feriados', () => {
    test('inclui os locais e junta nomes na mesma data', () => {
        const rows = mergeHolidays(2030, [
            { date: '2030-04-21', name: 'Páscoa' },
            { date: '2030-04-21', name: 'Tiradentes' },
        ])
        expect(rows.map((r) => r.date).sort()).toEqual([
            '2030-01-22',
            '2030-04-21',
            '2030-07-09',
            '2030-11-19',
            '2030-12-08',
        ])
        expect(rows.find((r) => r.date === '2030-04-21')?.name).toBe('Páscoa / Tiradentes')
    })

    test('API fora do ar não apaga os nacionais já gravados', async () => {
        runMigrations()
        await syncHolidays(async (year) => [{ date: `${year}-12-25`, name: 'Natal' }])
        const before = listHolidays()
        await syncHolidays(async () => {
            throw new Error('fora do ar')
        })
        expect(listHolidays()).toEqual(before)
        expect(before.some((h) => h.name === 'Natal')).toBe(true)
    })
})
