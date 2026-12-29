// Sessão: GET /auth/me alimenta o guard das rotas; login, logout e troca de senha.
import { type QueryClient, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { z } from "zod"
import { api } from "@/lib/api"
import { apiStatus } from "@/lib/api-error"
import { runWithToast } from "@/lib/mutation-toast"

export type Role = "super_admin" | "admin" | "collaborator"
export type AuthUser = { id: string; name: string; login: string; role: Role; collaboratorId: string | null }

export const loginSchema = z.object({
    login: z.string().trim().min(1, "Informe o usuário").max(60),
    password: z.string().min(1, "Informe a senha").max(128),
})
export type LoginForm = z.infer<typeof loginSchema>

export const meQueryOptions = queryOptions({
    queryKey: ["me"],
    queryFn: async () => (await api.get<{ user: AuthUser }>("/auth/me")).data.user,
    staleTime: 60_000,
    meta: { suppressErrorToast: true },
})

export const setupQueryOptions = queryOptions({
    queryKey: ["setup"],
    queryFn: async () => (await api.get<{ needsSetup: boolean }>("/auth/setup")).data.needsSetup,
    staleTime: 0,
    meta: { suppressErrorToast: true },
})

export type SetupForm = LoginForm & { code: string; name: string }

export const loadSession = (queryClient: QueryClient) =>
    queryClient.ensureQueryData(meQueryOptions).catch((error: unknown) => {
        if (apiStatus(error) === 401) return null
        throw error
    })

export function useAuth() {
    const queryClient = useQueryClient()
    const { data: user } = useQuery(meQueryOptions)

    const login = async (form: LoginForm) => {
        const result = await runWithToast(
            { loading: "Entrando...", success: "Bem-vindo", error: "Não foi possível entrar" },
            async () => (await api.post<{ user: AuthUser }>("/auth/login", form)).data.user,
        )
        if (result) {
            // só aqui, sem tela nenhuma usando os dados, dá para apagar o que era da conta anterior
            queryClient.clear()
            queryClient.setQueryData(meQueryOptions.queryKey, result)
        }
        return result !== null
    }

    const setup = async (form: SetupForm) => {
        const result = await runWithToast(
            { loading: "Criando...", success: "Super admin criado", error: "Não foi possível criar" },
            async () => (await api.post<{ user: AuthUser }>("/auth/setup", form)).data.user,
        )
        if (result) {
            queryClient.clear()
            queryClient.setQueryData(meQueryOptions.queryKey, result)
        }
        return result !== null
    }

    const logout = async () => {
        const result = await runWithToast(
            { loading: "Saindo...", success: "Até logo", error: "Não foi possível sair" },
            () => api.post("/auth/logout"),
        )
        // apagar tudo com a tela ainda aberta refaz as buscas, que voltam 401 e travam a ida para o login
        if (result) queryClient.removeQueries({ queryKey: meQueryOptions.queryKey })
        return result !== null
    }

    const changePassword = async (body: { currentPassword: string; newPassword: string }) =>
        (await runWithToast(
            { loading: "Salvando...", success: "Senha alterada", error: "Não foi possível alterar a senha" },
            () => api.post("/auth/password", body),
        )) !== null

    const isAdmin = !!user && user.role !== "collaborator"
    const isSuperAdmin = user?.role === "super_admin"
    return { user, isAdmin, isSuperAdmin, login, setup, logout, changePassword }
}
