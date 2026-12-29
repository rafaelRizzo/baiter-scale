import { describe, expect, test } from "vitest"
import { z } from "zod"
import "./zod-messages"

const message = (schema: z.ZodType, value: unknown) => schema.safeParse(value).error?.issues[0]?.message

describe("mensagens de validação", () => {
    test("saem em português quando o campo não define a própria", () => {
        expect(message(z.string().max(128), "x".repeat(129))).toBe("Máximo de 128 caracteres")
        expect(message(z.string(), undefined)).toBe("Preencha este campo")
        expect(message(z.string().max(1, "Texto longo"), "ab")).toBe("Texto longo")
    })
})
