// Mensagem padrão das validações de tela, igual à da API: vale quando o schema não define a própria.
import { z } from "zod"

z.config({
    customError: (issue) => {
        if (issue.code === "too_big") {
            if (issue.origin === "string") return `Máximo de ${issue.maximum} caracteres`
            return issue.origin === "array" ? "Itens demais" : "Valor alto demais"
        }
        if (issue.code === "too_small") return issue.origin === "string" ? "Preencha este campo" : "Valor baixo demais"
        if (issue.code === "invalid_type" && issue.input == null) return "Preencha este campo"
        return "Valor inválido"
    },
})
