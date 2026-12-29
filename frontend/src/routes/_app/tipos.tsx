// Cadastro dos tipos de lançamento e quanto cada um vale.
import { createFileRoute } from "@tanstack/react-router"
import { TagsIcon } from "lucide-react"
import { useState } from "react"
import { SettingsPage, SettingsRow } from "@/components/Settings/settings-list"
import { TypeDialog } from "@/components/Settings/type-dialog"
import { ToneBadge } from "@/components/shared/badges/tone-badge"
import { Badge } from "@/components/ui/badge"
import { type EntryType, useSettings } from "@/hooks/use-data"
import { formatDelta } from "@/lib/format"
import { requireAdmin } from "@/lib/require-admin"

export const Route = createFileRoute("/_app/tipos")({ beforeLoad: requireAdmin, component: TypesPage })

function TypesPage() {
    const { data: settings } = useSettings()
    const [editing, setEditing] = useState<EntryType | "new" | null>(null)

    return (
        <SettingsPage
            title="Tipos de lançamento"
            description="O que pode ser lançado no banco de folgas"
            newLabel="Novo tipo"
            onAdd={() => setEditing("new")}
            empty={
                settings && !settings.types.length
                    ? {
                          icon: <TagsIcon />,
                          title: "Nenhum tipo de lançamento",
                          description: "Crie os tipos que podem entrar no banco de folgas.",
                      }
                    : undefined
            }
        >
            {settings?.types.map((t) => (
                <SettingsRow key={t.id} onEdit={() => setEditing(t)}>
                    <span className="w-8 font-semibold">{t.symbol}</span>
                    <span>{t.description}</span>
                    {t.minutes === null ? (
                        <Badge variant="secondary" className="ml-auto">
                            Valor manual
                        </Badge>
                    ) : (
                        <ToneBadge tone={t.minutes < 0 ? "danger" : "success"} className="ml-auto tabular-nums">
                            {formatDelta(t.minutes)}
                        </ToneBadge>
                    )}
                </SettingsRow>
            ))}
            {editing ? <TypeDialog type={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
        </SettingsPage>
    )
}
