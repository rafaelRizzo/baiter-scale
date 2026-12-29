// Formatação de horas, dias e datas.
import { describe, expect, it } from "vitest"
import {
    formatDate,
    formatDays,
    formatDelta,
    formatRange,
    hoursToMinutes,
    minutesBetween,
    offLabel,
    today,
    weekday,
} from "./format"

describe("format", () => {
    it("horas e dias", () => {
        expect(formatDelta(720)).toBe("+12h")
        expect(formatDelta(-90)).toBe("-1,5h")
        expect(formatDays(2310)).toBe("4 dias, 6h 30min")
        expect(formatDays(480)).toBe("1 dia")
        expect(formatDays(30)).toBe("30min")
        expect(formatDays(-600)).toBe("-1 dia, 2h")
        expect(formatDays(0)).toBe("0h")
    })
    it("datas sem mudar de dia", () => {
        expect(formatDate("2026-12-28")).toBe("28/12/2026")
        expect(weekday("2026-12-28")).toBe("segunda-feira")
        expect(today(new Date("2026-12-29T02:00:00Z"))).toBe("2026-12-28")
    })
    it("lê horas digitadas", () => {
        expect(hoursToMinutes("-1,5")).toBe(-90)
        expect(hoursToMinutes("abc")).toBeNull()
        expect(hoursToMinutes("")).toBeNull()
    })
})

describe("horário parcial", () => {
    it("calcula a duração e escreve o intervalo", () => {
        expect(minutesBetween("14:00", "15:30")).toBe(90)
        expect(minutesBetween("14:00", "")).toBeNull()
        expect(formatRange("08:05", "12:00")).toBe("08h05-12h")
        expect(offLabel({ half: true, startsAt: "14:00", endsAt: "15:00" })).toBe("folga 14h-15h")
    })
})
