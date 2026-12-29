// Toda escrita: toast, e recarrega tudo (saldo, extrato e escala dependem um do outro).
import { useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { runWithToast } from "@/lib/mutation-toast"

export function useSave() {
    const queryClient = useQueryClient()
    return async (method: "post" | "put" | "patch" | "delete", url: string, body: unknown, success: string) => {
        const result = await runWithToast({ loading: "Salvando...", success, error: "Não foi possível salvar" }, () =>
            api.request({ method, url, data: body }),
        )
        await queryClient.invalidateQueries()
        return result !== null
    }
}
