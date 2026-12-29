// Criar e editar tipo de lançamento.
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { FormTextField } from "@/components/form/form-text-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import type { EntryType } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { hoursToMinutes } from "@/lib/format"

const schema = z.object({
    symbol: z.string().trim().min(1, "Informe o símbolo").max(4, "Máximo de 4 letras"),
    description: z.string().trim().min(1, "Informe a descrição").max(80),
    hours: z
        .string()
        .max(10)
        .refine((v) => !v.trim() || hoursToMinutes(v) !== null, "Número inválido")
        .refine((v) => Math.abs(hoursToMinutes(v) ?? 0) <= 10_000, "Máximo de 166 horas"),
})

export function TypeDialog({ type, onClose }: { type: EntryType | null; onClose: () => void }) {
    const save = useSave()
    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            symbol: type?.symbol ?? "",
            description: type?.description ?? "",
            hours: type?.minutes == null ? "" : String(type.minutes / 60).replace(".", ","),
        },
    })

    return (
        <FormDialog
            title={type ? "Editar tipo" : "Novo tipo"}
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            onSubmit={form.handleSubmit(async ({ symbol, description, hours }) => {
                const body = { symbol, description, minutes: hoursToMinutes(hours) }
                const done = type
                    ? await save("put", `/settings/entry-types/${type.id}`, body, "Tipo atualizado")
                    : await save("post", "/settings/entry-types", body, "Tipo criado")
                if (done) onClose()
            })}
        >
            <FormTextField control={form.control} name="symbol" maxLength={4} label="Símbolo" />
            <FormTextField control={form.control} name="description" maxLength={80} label="Descrição" />
            <FormTextField
                control={form.control}
                name="hours"
                maxLength={10}
                label="Horas (vazio = valor digitado no lançamento)"
                description="Mudar aqui não altera o que já foi lançado."
            />
        </FormDialog>
    )
}
