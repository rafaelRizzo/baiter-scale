// Cadastro de colaboradores: cor, saldo inicial e folga fixa.
import { createFileRoute } from "@tanstack/react-router"
import { UsersIcon } from "lucide-react"
import { useState } from "react"
import { CollaboratorDialog } from "@/components/Settings/collaborator-dialog"
import { SettingsPage, SettingsRow } from "@/components/Settings/settings-list"
import { ConfirmDeleteDialog } from "@/components/shared/dialogs/confirm-delete-dialog"
import { PersonAvatar } from "@/components/shared/display/person"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/hooks/use-auth"
import { type Collaborator, useCollaborators } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { WEEKDAYS } from "@/lib/calendar"
import { requireAdmin } from "@/lib/require-admin"

export const Route = createFileRoute("/_app/colaboradores")({ beforeLoad: requireAdmin, component: PeoplePage })

function PeoplePage() {
    const { data: collaborators = [], isSuccess } = useCollaborators()
    const [editing, setEditing] = useState<Collaborator | "new" | null>(null)
    const [removing, setRemoving] = useState<Collaborator | null>(null)
    const { isSuperAdmin } = useAuth()
    const save = useSave()

    return (
        <SettingsPage
            title="Colaboradores"
            description="Quem entra na escala e a folga fixa de cada um"
            newLabel="Novo colaborador"
            onAdd={() => setEditing("new")}
            empty={
                isSuccess && !collaborators.length
                    ? {
                          icon: <UsersIcon />,
                          title: "Nenhum colaborador ainda",
                          description: "Cadastre quem entra na escala. Depois crie o acesso de cada um.",
                      }
                    : undefined
            }
        >
            {collaborators.map((c) => (
                <SettingsRow
                    key={c.id}
                    onEdit={() => setEditing(c)}
                    onDelete={isSuperAdmin ? () => setRemoving(c) : undefined}
                >
                    <PersonAvatar person={c} />
                    <span className="font-medium">{c.name}</span>
                    {c.status === "inactive" ? <Badge variant="secondary">Inativo</Badge> : null}
                    <span className="text-muted-foreground ml-auto text-xs">
                        {c.offDays.length
                            ? `Folga: ${c.offDays.map((day) => WEEKDAYS[day]).join(", ")}`
                            : "Sem folga fixa"}
                    </span>
                </SettingsRow>
            ))}
            {editing ? (
                <CollaboratorDialog person={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
            ) : null}
            {removing ? (
                <ConfirmDeleteDialog
                    open
                    onOpenChange={() => setRemoving(null)}
                    title={`Apagar ${removing.name}?`}
                    description="Apaga também os lançamentos, as escalas, a foto e o acesso de colaborador. Não dá para desfazer. Para só tirar da equipe e manter o histórico, edite e marque como Inativo."
                    onConfirm={() => save("delete", `/collaborators/${removing.id}`, undefined, "Colaborador apagado")}
                />
            ) : null}
        </SettingsPage>
    )
}
