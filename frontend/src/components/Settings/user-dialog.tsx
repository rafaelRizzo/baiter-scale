// Criar e editar acesso; na edição a senha só muda se preenchida.
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { FormSelectField } from "@/components/form/form-select-field"
import { FormTextField } from "@/components/form/form-text-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import { useAuth } from "@/hooks/use-auth"
import type { Access, Collaborator } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"

export const roleLabels = { super_admin: "Super admin", admin: "Administrador", collaborator: "Colaborador" }
const NONE = "none"

const buildSchema = (creating: boolean) =>
    z.object({
        name: z.string().trim().min(1, "Informe o nome").max(80),
        login: z
            .string()
            .trim()
            .toLowerCase()
            .regex(/^[a-z0-9._-]{3,60}$/, "De 3 a 60 letras sem acento, números, ponto ou traço"),
        role: z.enum(["super_admin", "admin", "collaborator"]),
        collaboratorId: z.string().max(36),
        password: z
            .string()
            .max(128)
            .refine((v) => (!creating && !v) || v.length >= 8, "Mínimo de 8 caracteres"),
    })

type UserDialogProps = { access: Access | null; collaborators: Collaborator[]; onClose: () => void }

export function UserDialog({ access, collaborators, onClose }: UserDialogProps) {
    const save = useSave()
    const { user } = useAuth()
    // a própria senha se troca clicando no nome, no menu: lá a atual é pedida
    const own = access?.id === user?.id
    const form = useForm<z.infer<ReturnType<typeof buildSchema>>>({
        resolver: zodResolver(buildSchema(!access)),
        defaultValues: {
            name: access?.name ?? "",
            login: access?.login ?? "",
            role: access?.role ?? "collaborator",
            collaboratorId: access?.collaboratorId ?? NONE,
            password: "",
        },
    })
    const people = Object.fromEntries([[NONE, "Nenhum"], ...collaborators.map((c) => [c.id, c.name])])

    return (
        <FormDialog
            title={access ? "Editar acesso" : "Novo acesso"}
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            onSubmit={form.handleSubmit(async ({ password, collaboratorId, ...values }) => {
                const body = {
                    ...values,
                    collaboratorId: collaboratorId === NONE ? null : collaboratorId,
                    password: password || undefined,
                }
                const done = access
                    ? await save("put", `/users/${access.id}`, body, "Acesso atualizado")
                    : await save("post", "/users", body, "Acesso criado")
                if (done) onClose()
            })}
        >
            <FormTextField control={form.control} name="name" maxLength={80} label="Nome" />
            <FormTextField control={form.control} name="login" maxLength={60} label="Usuário" />
            <FormSelectField
                control={form.control}
                name="role"
                label="Papel"
                options={Object.keys(roleLabels)}
                labels={roleLabels}
            />
            <FormSelectField
                control={form.control}
                name="collaboratorId"
                label="Colaborador vinculado"
                options={Object.keys(people)}
                labels={people}
            />
            {own ? null : (
                <FormTextField
                    control={form.control}
                    name="password"
                    label={access ? "Nova senha (opcional)" : "Senha"}
                    type="password"
                    autoComplete="new-password"
                />
            )}
        </FormDialog>
    )
}
