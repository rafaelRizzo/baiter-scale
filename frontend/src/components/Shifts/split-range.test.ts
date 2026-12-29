import { describe, expect, it } from "vitest"
import { onCallRangesFor, rangeError, splitRange } from "./split-range"

describe("splitRange", () => {
    it("divide em partes iguais, em sequência", () => {
        expect(splitRange("12:00", "18:00", 2)).toEqual([
            { startsAt: "12:00", endsAt: "15:00" },
            { startsAt: "15:00", endsAt: "18:00" },
        ])
    })
    it("deixa a sobra com o último", () => {
        expect(splitRange("08:00", "09:00", 7).at(-1)).toEqual({ startsAt: "08:48", endsAt: "09:00" })
    })
})

describe("onCallRangesFor", () => {
    const own = { b: { endsAt: "20:00" } }
    it("sem dividir, só quem foi ajustado muda", () => {
        expect(onCallRangesFor(["a", "b"], "12:00", "18:00", false, own)).toEqual([
            { startsAt: "12:00", endsAt: "18:00" },
            { startsAt: "12:00", endsAt: "20:00" },
        ])
    })
    it("uma pessoa só usa o horário geral", () => {
        expect(onCallRangesFor(["b"], "12:00", "18:00", false, own)).toEqual([{ startsAt: "12:00", endsAt: "18:00" }])
    })
})

describe("rangeError", () => {
    const check = (startsAt: string, endsAt: string) => rangeError({ startsAt, endsAt }, "12:00", "18:00")
    it("aceita dentro do horário, inclusive nas pontas", () => {
        expect(check("12:00", "18:00")).toBeUndefined()
    })
    it("recusa começar antes, terminar depois ou inverter", () => {
        expect(check("11:00", "18:00")).toContain("dentro de")
        expect(check("12:00", "19:00")).toContain("dentro de")
        expect(check("15:00", "14:00")).toContain("depois do início")
        expect(check("", "14:00")).toBe("Informe o início")
    })
})
