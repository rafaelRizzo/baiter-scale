// Tela de cadastro: cabeçalho com "Novo" e a lista em um card, uma linha por registro.
import { PlusIcon } from "lucide-react"
import type { ReactNode } from "react"
import { RowActions } from "@/components/shared/display/row-actions"
import { ListEmpty } from "@/components/shared/feedback/list-empty"
import { PageHeader } from "@/components/shared/layout/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

type SettingsPageProps = {
    title: string
    description: string
    newLabel?: string
    onAdd?: () => void
    // passado só quando a lista carregou e não tem nada: entra no lugar do card
    empty?: { icon: ReactNode; title: string; description: string }
    children: ReactNode
}

export function SettingsPage({ title, description, newLabel, onAdd, empty, children }: SettingsPageProps) {
    const addButton = onAdd ? (
        <Button size="lg" onClick={onAdd}>
            <PlusIcon />
            {newLabel}
        </Button>
    ) : null

    return (
        <div className="mx-auto max-w-3xl">
            {/* vazio, o botão fica só no meio, junto da explicação */}
            <PageHeader title={title} description={description} actions={empty ? null : addButton} />
            {empty ? (
                <ListEmpty {...empty} action={addButton} />
            ) : (
                <Card>
                    <CardContent className="divide-y">{children}</CardContent>
                </Card>
            )}
            {/* os dialogs vêm em children: sem o card eles ainda precisam ser montados */}
            {empty ? children : null}
        </div>
    )
}

export function SettingsRow({
    children,
    onEdit,
    onDelete,
}: {
    children: ReactNode
    onEdit: () => void
    onDelete?: () => void
}) {
    return (
        <div className="flex min-h-12 items-center justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{children}</div>
            <RowActions label="registro" onEdit={onEdit} onDelete={onDelete} />
        </div>
    )
}
