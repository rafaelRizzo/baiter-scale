// Regras de duplicidade do dia.
import { describe, expect, it } from "vitest"
import { dayConflict } from "./day-conflict"

describe("dayConflict", () => {
    const base = { credits: true, entries: [], scheduled: false, saturday: false }
    it("avisa o que já existe no dia", () => {
        expect(dayConflict({ ...base, mode: "off" })).toBeNull()
        expect(dayConflict({ ...base, mode: "off", scheduled: true })).toContain("escalada")
        expect(dayConflict({ ...base, mode: "off", entries: [{ deltaMinutes: -240, symbol: "M" }] })).toContain("folga")
        expect(dayConflict({ ...base, mode: "work", entries: [{ deltaMinutes: 360, symbol: "S" }] })).toContain("horas")
        expect(dayConflict({ ...base, mode: "work", credits: false, entries: [{ deltaMinutes: 360 }] })).toBeNull()
        const half = [{ deltaMinutes: -240, symbol: "M" }]
        expect(dayConflict({ ...base, mode: "work", entries: half })).toBeNull()
        expect(dayConflict({ ...base, mode: "work", entries: half, saturday: true })).toContain("de folga")
        expect(dayConflict({ ...base, mode: "off", entries: [{ deltaMinutes: 360 }] })).toContain("horas ganhas")
        expect(dayConflict({ ...base, mode: "off", scheduled: true, partial: true })).toBeNull()
        // segunda folga no dia avisa, mesmo parcial ou depois de uma saída mais cedo
        const early = [{ deltaMinutes: -60, symbol: "S" }]
        expect(dayConflict({ ...base, mode: "off", entries: early })).toContain("folga")
        expect(dayConflict({ ...base, mode: "off", entries: early, partial: true })).toContain("folga")
        expect(dayConflict({ ...base, mode: "work", entries: early })).toBeNull()
    })
})
