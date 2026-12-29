// Traduz erro do axios (envelope { success: false, message, errors? } do backend) em texto para toast e formulário.
import { isAxiosError } from "axios"

type ApiErrorBody = { message?: string; errors?: { path: string; message: string }[] }

const statusFallback: Record<number, string> = {
    401: "Sessão expirada, entre novamente",
    403: "Você não tem permissão para isso",
    404: "Não encontrado",
    409: "Conflito com o estado atual do registro",
    429: "Muitas tentativas, aguarde um instante",
    502: "Serviço externo indisponível, tente de novo",
}

// nome de cada campo da API como aparece na tela
const fieldLabels: Record<string, string> = {
    name: "Nome",
    login: "Usuário",
    password: "Senha",
    currentPassword: "Senha atual",
    newPassword: "Nova senha",
    minutes: "Horas",
    openingMinutes: "Saldo inicial",
    date: "Data",
    startsAt: "Início",
    endsAt: "Fim",
    note: "Observação",
    symbol: "Símbolo",
    description: "Descrição",
    color: "Cor",
    code: "Código",
}

// o caminho vem como "/minutes" ou "hours.0.endsAt": interessa o último campo conhecido
const fieldError = ({ path, message }: { path: string; message: string }) => {
    const field = path.split(/[./]/).findLast((part) => fieldLabels[part])
    return field ? `${fieldLabels[field]}: ${message}` : message
}

export const apiError = (err: unknown, fallback: string) => {
    if (!isAxiosError<ApiErrorBody>(err)) return fallback
    if (!err.response) return "Sem conexão com o servidor"
    const { status, data, headers } = err.response
    const first = data?.errors?.[0]
    const base = first ? fieldError(first) : (data?.message ?? statusFallback[status] ?? fallback)
    // x-request-id ajuda o suporte a achar a requisição no log
    const requestId = status >= 500 ? headers["x-request-id"] : null
    return requestId ? `${base} (id ${requestId})` : base
}

export const apiStatus = (err: unknown) => (isAxiosError(err) ? err.response?.status : undefined)
