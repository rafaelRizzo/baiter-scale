// Raiz: avisos (toast) e tela de erro quando a API está fora.
import type { QueryClient } from "@tanstack/react-query"
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router"
import { NotFoundPage } from "@/components/shared/feedback/not-found-page"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    component: () => (
        <>
            <Outlet />
            <Toaster richColors closeButton position="top-right" />
        </>
    ),
    errorComponent: () => (
        <div className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
            <p>Não foi possível falar com o servidor.</p>
            <Button onClick={() => window.location.reload()}>Tentar de novo</Button>
        </div>
    ),
    notFoundComponent: NotFoundPage,
})
