// Troca da própria senha.
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { FormTextField } from "@/components/form/form-text-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import { useAuth } from "@/hooks/use-auth"

const schema = z.object({
    currentPassword: z.string().min(1, "Informe a senha atual").max(128),
    newPassword: z.string().min(8, "Mínimo de 8 caracteres").max(128),
})

export function PasswordDialog({ onClose }: { onClose: () => void }) {
    const { changePassword } = useAuth()
    const form = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: "", newPassword: "" } })

    return (
        <FormDialog
            title="Trocar senha"
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            onSubmit={form.handleSubmit(async (values) => {
                if (await changePassword(values)) onClose()
            })}
        >
            <FormTextField
                control={form.control}
                name="currentPassword"
                label="Senha atual"
                type="password"
                autoComplete="current-password"
            />
            <FormTextField
                control={form.control}
                name="newPassword"
                label="Nova senha"
                type="password"
                autoComplete="new-password"
            />
        </FormDialog>
    )
}
