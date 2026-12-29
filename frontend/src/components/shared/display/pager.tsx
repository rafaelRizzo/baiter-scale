// Setas de página para listas paginadas só na tela.
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type PagerProps = { page: number; pages: number; onChange: (page: number) => void; className?: string }

export function Pager({ page, pages, onChange, className }: PagerProps) {
    return (
        <nav
            aria-label="Páginas da lista"
            className={cn("flex items-center justify-between gap-2 border-t", className)}
        >
            <Button
                variant="outline"
                size="icon-lg"
                aria-label="Página anterior"
                disabled={page === 0}
                onClick={() => onChange(page - 1)}
            >
                <ChevronLeftIcon />
            </Button>
            <span className="text-muted-foreground text-xs tabular-nums" aria-live="polite">
                {page + 1} de {pages}
            </span>
            <Button
                variant="outline"
                size="icon-lg"
                aria-label="Próxima página"
                disabled={page === pages - 1}
                onClick={() => onChange(page + 1)}
            >
                <ChevronRightIcon />
            </Button>
        </nav>
    )
}
