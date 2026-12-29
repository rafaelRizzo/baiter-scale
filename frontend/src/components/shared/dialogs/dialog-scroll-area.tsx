// Corpo rolável de dialog: o grid com `minmax(0,1fr)` dá altura (linha) e largura (coluna) definidas ao ScrollArea, sem isso
// o conteúdo vaza por cima do rodapé, não rola e texto sem quebra alarga o dialog por fora. Cabeçalho e rodapé do dialog ficam fixos (mesmo padrão do sofon-pabx).
import type { ReactNode } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"

// Sangra até as bordas do dialog (desfaz o p-4 e o gap-4 dele) para a barra ficar encostada na direita; o recuo vai por dentro.
// `autoHide`: a barra só aparece com o mouse sobre a área ou rolando e flutua sobre o conteúdo (sem reservar espaço).
export function DialogScrollArea({ children, autoHide = false }: { children: ReactNode; autoHide?: boolean }) {
    return (
        <div className="-m-4 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
            <ScrollArea autoHide={autoHide} className="min-h-0 min-w-0">
                <div className="p-4">{children}</div>
            </ScrollArea>
        </div>
    )
}
