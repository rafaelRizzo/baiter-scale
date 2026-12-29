// Cadastro de acessos: quem entra no sistema e com qual papel.
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { SettingsPage, SettingsRow } from "@/components/Settings/settings-list"
import { roleLabels, UserDialog } from "@/components/Settings/user-dialog"
import { ConfirmDeleteDialog } from "@/components/shared/dialogs/confirm-delete-dialog"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/hooks/use-auth"
import { type Access, useAccesses, useCollaborators } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { requireSuperAdmin } from "@/lib/require-admin"

export const Route = createFileRoute("/_app/acessos")({ beforeLoad: requireSuperAdmin, component: AccessPage })

function AccessPage() {
    const { user } = useAuth()
    const save = useSave()
    const { data: accesses = [] } = useAccesses(true)
    const { data: collaborators = [] } = useCollaborators()
    const [editing, setEditing] = useState<Access | "new" | null>(null)
    const [deleting, setDeleting] = useState<Access | null>(null)

    return (
        <SettingsPage
            title="Acessos"
            description="Quem entra no sistema"
            newLabel="Novo acesso"
            onAdd={() => setEditing("new")}
        >
            {accesses.map((a) => (
                <SettingsRow
                    key={a.id}
                    onEdit={() => setEditing(a)}
                    onDelete={a.id === user?.id ? undefined : () => setDeleting(a)}
                >
                    <span className="font-medium">{a.name}</span>
                    <span className="text-muted-foreground text-xs">{a.login}</span>
                    <Badge variant="secondary" className="ml-auto">
                        {roleLabels[a.role]}
                    </Badge>
                </SettingsRow>
            ))}
            {editing ? (
                <UserDialog
                    access={editing === "new" ? null : editing}
                    collaborators={collaborators}
                    onClose={() => setEditing(null)}
                />
            ) : null}
            <ConfirmDeleteDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Apagar acesso?"
                description={`${deleting?.name ?? ""} não entra mais. O extrato continua.`}
                onConfirm={() => save("delete", `/users/${deleting?.id}`, undefined, "Acesso apagado")}
            />
        </SettingsPage>
    )
}
