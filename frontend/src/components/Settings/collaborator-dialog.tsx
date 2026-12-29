// Criar e editar colaborador.
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"
import { FormColorField } from "@/components/form/form-color-field"
import { FormSelectField } from "@/components/form/form-select-field"
import { FormTextField } from "@/components/form/form-text-field"
import { AvatarField } from "@/components/Settings/avatar-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import type { Collaborator } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { WEEKDAYS } from "@/lib/calendar"
import { hoursToMinutes } from "@/lib/format"

const statusLabels = { active: "Ativo", inactive: "Inativo" }

const schema = z.object({
    name: z.string().trim().min(1, "Informe o nome").max(80),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use o formato #AABBCC"),
    opening: z
        .string()
        .max(10)
        .refine((v) => hoursToMinutes(v) !== null, "Número inválido")
        .refine((v) => Math.abs(hoursToMinutes(v) ?? 0) <= 100_000, "Máximo de 1.666 horas"),
    status: z.enum(["active", "inactive"]),
    offDays: z.array(z.number().int().min(0).max(6)).max(7),
})

export function CollaboratorDialog({ person, onClose }: { person: Collaborator | null; onClose: () => void }) {
    const save = useSave()
    const form = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: person?.name ?? "",
            color: person?.color ?? "#16A34A",
            opening: String((person?.openingMinutes ?? 0) / 60).replace(".", ","),
            status: person?.status ?? "active",
            offDays: person?.offDays ?? [],
        },
    })

    return (
        <FormDialog
            title={person ? "Editar colaborador" : "Novo colaborador"}
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            onSubmit={form.handleSubmit(async ({ name, color, opening, status, offDays }) => {
                const body = { name, color, openingMinutes: hoursToMinutes(opening) ?? 0, offDays }
                const done = person
                    ? await save("patch", `/collaborators/${person.id}`, { ...body, status }, "Colaborador atualizado")
                    : await save("post", "/collaborators", body, "Colaborador criado")
                if (done) onClose()
            })}
        >
            {person ? <AvatarField person={person} /> : null}
            <FormTextField control={form.control} name="name" maxLength={80} label="Nome" />
            <FormColorField control={form.control} name="color" label="Cor" />
            <FormTextField control={form.control} name="opening" maxLength={10} label="Saldo inicial (horas)" />
            <Controller
                control={form.control}
                name="offDays"
                render={({ field }) => (
                    <Field>
                        <FieldLabel>Folga fixa da semana</FieldLabel>
                        <div className="grid grid-cols-7 gap-1">
                            {WEEKDAYS.map((label, day) => {
                                const on = field.value.includes(day)
                                return (
                                    <Button
                                        key={label}
                                        type="button"
                                        size="lg"
                                        className="px-0"
                                        variant={on ? "default" : "outline"}
                                        aria-pressed={on}
                                        onClick={() =>
                                            field.onChange(
                                                on
                                                    ? field.value.filter((d) => d !== day)
                                                    : [...field.value, day].sort(),
                                            )
                                        }
                                    >
                                        {label}
                                    </Button>
                                )
                            })}
                        </div>
                    </Field>
                )}
            />
            {person ? (
                <FormSelectField
                    control={form.control}
                    name="status"
                    label="Situação"
                    options={Object.keys(statusLabels)}
                    labels={statusLabels}
                />
            ) : null}
        </FormDialog>
    )
}
