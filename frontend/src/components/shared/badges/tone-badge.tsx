// Selo com tom semântico (verde ok, vermelho problema, âmbar atenção, azul em curso), recorte do crm-callcenter.
import type { ComponentProps } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type Tone = "success" | "danger" | "warning" | "info"

// Fundo e borda com a mesma cor e opacidade; `bg-clip-padding` impede a borda translúcida de somar com o fundo.
const toneClasses: Record<Tone, string> = {
    success:
        "border-emerald-500/20 bg-emerald-500/20 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/20 dark:text-emerald-200",
    danger: "border-red-500/20 bg-red-500/20 text-red-700 dark:border-red-400/20 dark:bg-red-400/20 dark:text-red-200",
    warning:
        "border-amber-500/20 bg-amber-500/20 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/20 dark:text-amber-200",
    info: "border-sky-500/20 bg-sky-500/20 text-sky-700 dark:border-sky-400/20 dark:bg-sky-400/20 dark:text-sky-200",
}

export function ToneBadge({ tone, className, ...props }: ComponentProps<typeof Badge> & { tone: Tone }) {
    return <Badge variant="outline" className={cn("bg-clip-padding", toneClasses[tone], className)} {...props} />
}
