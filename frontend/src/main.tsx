// Entrada: providers, roteador e volta ao login quando a sessão acaba.
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@/index.css"
import { QueryProvider, queryClient } from "@/components/shared/providers/query-provider"
import { ThemeProvider } from "@/components/shared/providers/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { meQueryOptions } from "@/hooks/use-auth"
import { setSessionExpiredHandler } from "@/lib/api"
import { routeTree } from "./routeTree.gen"
import "@/lib/zod-messages"

const router = createRouter({ routeTree, context: { queryClient }, defaultPreload: "intent" })

declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router
    }
}

setSessionExpiredHandler(() => {
    // várias buscas falham juntas: só a primeira navega
    if (router.state.location.pathname === "/login") return
    queryClient.removeQueries({ queryKey: meQueryOptions.queryKey })
    void router.navigate({ to: "/login" })
})

const root = document.getElementById("root")
if (!root) throw new Error("#root não encontrado")

createRoot(root).render(
    <StrictMode>
        <ThemeProvider defaultTheme="dark">
            <QueryProvider>
                <TooltipProvider>
                    <RouterProvider router={router} />
                </TooltipProvider>
            </QueryProvider>
        </ThemeProvider>
    </StrictMode>,
)
