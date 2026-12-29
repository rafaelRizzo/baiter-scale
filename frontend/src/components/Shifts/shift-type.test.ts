import { describe, expect, it } from "vitest"
import { nextType } from "./shift-type"

// 2027-01-01 é sexta e feriado, 2027-01-02 é sábado, 2027-01-04 é segunda
describe("nextType", () => {
    it("acompanha a data enquanto ninguém escolheu", () => {
        expect(nextType("custom", "custom", "2027-01-01", true)).toBe("holiday")
        expect(nextType("holiday", "holiday", "2027-01-02", false)).toBe("saturday")
    })

    it("mantém a escolha da pessoa", () => {
        expect(nextType("custom", "holiday", "2027-01-01", true)).toBeNull()
    })

    it("tira o sábado de um dia que não é sábado", () => {
        expect(nextType("saturday", "custom", "2027-01-04", false)).toBe("custom")
    })
})
