// Contas do calendário.
import { describe, expect, it } from "vitest"
import { addMonths, dayTeam, hoursOf, monthDays, nextHoliday } from "./calendar"

describe("calendar", () => {
    it("vira o ano", () => {
        expect(addMonths("2026-12", 1)).toBe("2027-01")
        expect(addMonths("2027-01", -1)).toBe("2026-12")
    })
    it("separa escalado, quem trabalha e quem folga", () => {
        const people = [
            { id: "bruno", status: "active" as const, offDays: [0, 5] },
            { id: "ana", status: "active" as const, offDays: [0, 6] },
        ]
        const ids = (date: string, shifts: { date: string; collaboratorId: string }[] = []) => {
            const team = dayTeam(date, shifts, people, "2026-12-28")
            return [team.scheduled, team.regular, team.off].map((list) => list.map((p) => p.id))
        }
        // sexta
        expect(ids("2027-01-01")).toEqual([[], ["ana"], ["bruno"]])
        // sábado: a escala vence a folga fixa
        expect(ids("2027-01-02")).toEqual([[], ["bruno"], ["ana"]])
        expect(ids("2027-01-02", [{ date: "2027-01-02", collaboratorId: "ana" }])).toEqual([["ana"], ["bruno"], []])
        // passado não muda
        expect(ids("2026-11-27")).toEqual([[], [], []])
    })
    it("folga do banco tira quem trabalharia pela folga fixa, meia não", () => {
        const people = [{ id: "bruno", status: "active" as const, offDays: [0] }]
        const off = (half: boolean) => [{ date: "2027-01-02", collaboratorId: "bruno", half }]
        expect(dayTeam("2027-01-02", [], people, "2026-12-28", off(false)).regular).toEqual([])
        // meia folga em dia útil continua trabalhando (no sábado a API manda half falso)
        expect(dayTeam("2027-01-02", [], people, "2026-12-28", off(true)).regular).toEqual(people)
    })
    it("conta os dias", () => {
        expect(monthDays("2028-02")).toHaveLength(29)
    })
})

describe("nextHoliday", () => {
    // 2027-01-03 é domingo
    const holidays = [{ date: "2026-12-25" }, { date: "2027-01-03" }, { date: "2027-01-22" }]

    it("pula o passado e o domingo", () => {
        expect(nextHoliday("2026-12-28", holidays, [])).toBe("2027-01-22")
    })
    it("considera feriado lançado só na escala", () => {
        expect(nextHoliday("2026-12-28", holidays, [{ date: "2027-01-04", type: "holiday" }])).toBe("2027-01-04")
    })
    it("fica vazio sem feriado pela frente", () => {
        expect(nextHoliday("2027-02-01", holidays, [{ date: "2027-02-06", type: "saturday" }])).toBeUndefined()
    })
})

describe("hoursOf", () => {
    const week = [
        { day: "friday", startsAt: "08:00", endsAt: "20:00" },
        { day: "holiday", startsAt: "09:00", endsAt: "13:00" },
    ]
    // 2027-01-01 é sexta, 2027-01-03 é domingo
    it("usa o dia da semana, ou o horário de feriado", () => {
        expect(hoursOf("2027-01-01", false, week, [])).toEqual({ startsAt: "08:00", endsAt: "20:00", changed: false })
        expect(hoursOf("2027-01-01", true, week, [])).toEqual({ startsAt: "09:00", endsAt: "13:00", changed: false })
        expect(hoursOf("2027-01-03", true, week, [])).toBeNull()
    })
    it("a troca na data vence, inclusive para fechar", () => {
        const open = [{ date: "2027-01-01", startsAt: "09:00", endsAt: "12:00" }]
        expect(hoursOf("2027-01-01", true, week, open)).toEqual({ startsAt: "09:00", endsAt: "12:00", changed: true })
        const closed = [{ date: "2027-01-01", startsAt: null, endsAt: null }]
        expect(hoursOf("2027-01-01", false, week, closed)).toBeNull()
    })
})
