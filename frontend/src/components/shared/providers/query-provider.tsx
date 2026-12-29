// QueryClient único: sem repetição automática, toast global para falha de leitura.
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiError, apiStatus } from "@/lib/api-error"

export const queryClient = new QueryClient({
    queryCache: new QueryCache({
        onError: (error, query) => {
            if (query.meta?.suppressErrorToast || apiStatus(error) === 401) return
            toast.error(apiError(error, "Erro ao carregar dados"))
        },
    }),
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 30_000 } },
})

export function QueryProvider({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
