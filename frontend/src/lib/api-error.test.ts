import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, test } from "vitest"
import { apiError } from "./api-error"

const fail = (path: string, message: string) =>
    new AxiosError("x", "ERR", undefined, undefined, {
        status: 400,
        data: { message: "Erro de validação", errors: [{ path, message }] },
        headers: {},
    } as unknown as AxiosResponse)

describe("apiError", () => {
    test("troca o caminho interno pelo nome do campo na tela", () => {
        expect(apiError(fail("/minutes", "Valor alto demais"), "")).toBe("Horas: Valor alto demais")
        expect(apiError(fail("hours.0.endsAt", "Valor inválido"), "")).toBe("Fim: Valor inválido")
        expect(apiError(fail("/desconhecido", "Valor inválido"), "")).toBe("Valor inválido")
    })
})
