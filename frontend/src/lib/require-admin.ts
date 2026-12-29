// Guarda das telas de cadastro: sem permissão volta ao painel (o backend é quem decide de fato).
import type { QueryClient } from "@tanstack/react-query"
import { redirect } from "@tanstack/react-router"
import { loadSession, type Role } from "@/hooks/use-auth"

const requireRole =
    (...roles: Role[]) =>
    async ({ context }: { context: { queryClient: QueryClient } }) => {
        const role = (await loadSession(context.queryClient))?.role
        if (!role || !roles.includes(role)) throw redirect({ to: "/" })
    }

export const requireAdmin = requireRole("super_admin", "admin")
export const requireSuperAdmin = requireRole("super_admin")
