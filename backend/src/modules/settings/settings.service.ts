// Leitura e escrita da configuração.
import { eq } from 'drizzle-orm'
import { db } from '../../db/client'
import { businessHours, dayHours, entryTypes } from '../../db/schema'
import { AppError } from '../../lib/app-error'
import { rethrowUniqueConflict } from '../../lib/errors'
import type { DayHoursBody, EntryTypeBody, HoursBody } from './settings.schema'

const DUPLICATE = 'Já existe um tipo com esse símbolo'

export const listHours = () => ({
    hours: db.select().from(businessHours).all(),
    dayHours: db.select().from(dayHours).all(),
})

export const getSettings = () => ({
    types: db.select().from(entryTypes).all(),
    ...listHours(),
})

export const saveDayHours = (date: string, input: DayHoursBody) =>
    db
        .insert(dayHours)
        .values({ date, ...input })
        .onConflictDoUpdate({ target: dayHours.date, set: input })
        .run()

// apagar é voltar ao horário da semana; repetir não é erro
export const clearDayHours = (date: string) => db.delete(dayHours).where(eq(dayHours.date, date)).run()

export const createEntryType = (input: EntryTypeBody) => {
    try {
        db.insert(entryTypes).values(input).run()
    } catch (error) {
        rethrowUniqueConflict(error, DUPLICATE)
    }
}

export const updateEntryType = (id: string, input: EntryTypeBody) => {
    if (!db.select().from(entryTypes).where(eq(entryTypes.id, id)).get()) {
        throw new AppError('Tipo não encontrado', 404)
    }
    try {
        db.update(entryTypes).set(input).where(eq(entryTypes.id, id)).run()
    } catch (error) {
        rethrowUniqueConflict(error, DUPLICATE)
    }
}

export const saveHours = ({ hours }: HoursBody) =>
    db.transaction((tx) => {
        tx.delete(businessHours).run()
        if (hours.length) tx.insert(businessHours).values(hours).run()
    })
