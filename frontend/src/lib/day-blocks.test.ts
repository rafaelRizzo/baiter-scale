// Blocos de dia de folga.
import { describe, expect, it } from "vitest"
import { blockFills } from "./day-blocks"

describe("blocos de folga", () => {
    it("um bloco por dia que a pessoa tem, sem vazios sobrando", () => {
        expect(blockFills(720)).toEqual([1, 0.5])
        expect(blockFills(960)).toEqual([1, 1])
        expect(blockFills(0)).toEqual([])
        expect(blockFills(-60)).toEqual([])
    })
})
