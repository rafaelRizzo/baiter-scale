// Instância única do axios: a sessão vai em cookie httpOnly, na mesma origem.
import axios, { isAxiosError } from "axios"

export const api = axios.create({ baseURL: "/api/v1" })

let onSessionExpired: (() => void) | null = null
export const setSessionExpiredHandler = (handler: () => void) => {
    onSessionExpired = handler
}

api.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
        // as rotas de /auth tratam o próprio 401
        if (isAxiosError(error) && error.response?.status === 401 && !error.config?.url?.startsWith("/auth/")) {
            onSessionExpired?.()
        }
        throw error
    },
)
