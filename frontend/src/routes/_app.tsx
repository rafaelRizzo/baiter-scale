// Layout das telas protegidas: sem sessão vai para o login.
import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router"
import { AppSidebar } from "@/components/shared/layout/app-sidebar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { loadSession } from "@/hooks/use-auth"

export const Route = createFileRoute("/_app")({
    beforeLoad: async ({ context }) => {
        if (!(await loadSession(context.queryClient))) throw redirect({ to: "/login" })
    },
    component: AppLayout,
})

// o SidebarProvider grava o cookie ao recolher mas não lê: sem isto o F5 voltava aberta
// sem escolha salva, começa recolhida em janela estreita para sobrar espaço
const sidebarOpenByDefault = () => {
    const saved = document.cookie.match(/(?:^|; )sidebar_state=(true|false)/)?.[1]
    return saved ? saved === "true" : window.innerWidth >= 1024
}

function AppLayout() {
    const path = useRouterState({ select: (state) => state.location.pathname })

    // altura travada na janela: quem rola é o ScrollArea do conteúdo, não o navegador
    return (
        <SidebarProvider className="h-svh" defaultOpen={sidebarOpenByDefault()}>
            <AppSidebar />
            <SidebarInset className="min-h-0 min-w-0">
                <header className="border-b p-2 md:hidden">
                    <SidebarTrigger aria-label="Abrir menu" />
                </header>
                {/* key: cada tela começa no topo */}
                <ScrollArea key={path} className="min-h-0 flex-1">
                    <div className="animate-in fade-in p-4 duration-200 ease-out">
                        <Outlet />
                    </div>
                </ScrollArea>
            </SidebarInset>
        </SidebarProvider>
    )
}
