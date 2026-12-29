// Criar e editar lançamento do extrato.
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { FormDateField } from "@/components/form/form-date-field"
import { FormSelectField } from "@/components/form/form-select-field"
import { FormTextField } from "@/components/form/form-text-field"
import { FormTextareaField } from "@/components/form/form-textarea-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import type { Entry, EntryType } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { formatDelta, hoursToMinutes, minutesBetween, today } from "@/lib/format"

const PENDING = "pending"

type EntryDialogProps = {
    collaboratorId: string
    types: EntryType[]
    entry: Entry | null
    onClose: () => void
}

// Espelha entryBodySchema de backend/src/modules/entries
const buildSchema = (types: EntryType[], timed: boolean) =>
    z
        .object({
            date: z.string().min(1, "Informe a data").max(10),
            typeId: z.string().min(1, "Escolha o tipo").max(36),
            hours: z.string().max(10),
            startsAt: z.string().max(5),
            endsAt: z.string().max(5),
            note: z.string().trim().max(500, "Máximo de 500 caracteres"),
        })
        .superRefine((values, ctx) => {
            if (types.find((t) => t.id === values.typeId)?.minutes !== null) return
            if (timed) {
                if ((minutesBetween(values.startsAt, values.endsAt) ?? 0) <= 0) {
                    ctx.addIssue({ code: "custom", path: ["endsAt"], message: "O fim precisa ser depois do início" })
                }
                return
            }
            const minutes = hoursToMinutes(values.hours)
            if (!minutes) {
                ctx.addIssue({ code: "custom", path: ["hours"], message: "Informe as horas, ex: -1,5" })
            } else if (Math.abs(minutes) > 100_000) {
                ctx.addIssue({ code: "custom", path: ["hours"], message: "Máximo de 1.666 horas" })
            }
            if (!values.note) ctx.addIssue({ code: "custom", path: ["note"], message: "Explique o ajuste" })
        })

export function EntryDialog({ collaboratorId, types, entry, onClose }: EntryDialogProps) {
    const save = useSave()
    // lançamento com horário continua com horário, ganhando ou usando como antes
    const timed = !!entry?.startsAt
    const sign = entry && entry.deltaMinutes < 0 ? -1 : 1
    const form = useForm({
        resolver: zodResolver(buildSchema(types, timed)),
        defaultValues: {
            date: entry?.date ?? today(),
            typeId: entry ? (entry.typeId ?? PENDING) : "",
            hours: entry ? String(entry.deltaMinutes / 60).replace(".", ",") : "",
            startsAt: entry?.startsAt ?? "",
            endsAt: entry?.endsAt ?? "",
            note: entry?.note ?? "",
        },
    })
    const typeId = useWatch({ control: form.control, name: "typeId" })
    const manual = types.find((t) => t.id === typeId)?.minutes === null

    const labels = Object.fromEntries([
        ...types.map((t) => [
            t.id,
            `${t.symbol} - ${t.description}${t.minutes === null ? "" : ` (${formatDelta(t.minutes)})`}`,
        ]),
        [PENDING, "Pendente (define depois)"],
    ])

    return (
        <FormDialog
            title={entry ? "Editar lançamento" : "Novo lançamento"}
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            onSubmit={form.handleSubmit(async ({ date, typeId: chosen, hours, startsAt, endsAt, note }) => {
                const body = {
                    collaboratorId,
                    date,
                    typeId: chosen === PENDING ? null : chosen,
                    minutes: manual
                        ? timed
                            ? sign * (minutesBetween(startsAt, endsAt) ?? 0)
                            : (hoursToMinutes(hours) ?? undefined)
                        : undefined,
                    startsAt: manual && timed ? startsAt : undefined,
                    endsAt: manual && timed ? endsAt : undefined,
                    note,
                }
                const done = entry
                    ? await save("put", `/entries/${entry.id}`, body, "Lançamento atualizado")
                    : await save("post", "/entries", body, "Lançamento criado")
                if (done) onClose()
            })}
        >
            <FormDateField control={form.control} name="date" label="Data" />
            <FormSelectField
                control={form.control}
                name="typeId"
                label="Tipo"
                options={Object.keys(labels)}
                labels={labels}
                placeholder="Escolha o tipo"
            />
            {manual && timed ? (
                <div className="grid grid-cols-2 items-start gap-3">
                    <FormTextField control={form.control} name="startsAt" label="Das" type="time" />
                    <FormTextField control={form.control} name="endsAt" label="Até" type="time" />
                </div>
            ) : null}
            {manual && !timed ? (
                <FormTextField
                    control={form.control}
                    name="hours"
                    maxLength={10}
                    label="Horas (negativo desconta)"
                    placeholder="-1,5"
                    inputMode="text"
                />
            ) : null}
            <FormTextareaField control={form.control} name="note" label="Observação" />
        </FormDialog>
    )
}
