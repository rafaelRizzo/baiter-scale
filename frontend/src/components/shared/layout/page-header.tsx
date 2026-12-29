// Cabeçalho padrão de página: título, descrição e ações.
import type { ReactNode } from "react"

type PageHeaderProps = { title: string; description?: ReactNode; actions?: ReactNode }

export function PageHeader({ title, description, actions }: PageHeaderProps) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-3 pb-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {description ? <p className="text-muted-foreground pt-1 text-sm">{description}</p> : null}
            </div>
            {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
    )
}
