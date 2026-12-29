// Troca o expediente de uma data só (feriado reduzido, véspera); o horário da semana fica como está.
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { FormTextField } from "@/components/form/form-text-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import type { BusinessHours, DayHours, Holiday, Shift } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { hoursOf, isHoliday } from "@/lib/calendar"
import { formatDate } from "@/lib/format"

const schema = z
    .object({ open: z.boolean(), startsAt: z.string().max(5), endsAt: z.string().max(5) })
    .superRefine(({ open, startsAt, endsAt }, ctx) => {
        if (!open) return
        if (!startsAt) ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Informe o início" })
        if (!endsAt || endsAt <= startsAt) {
            ctx.addIssue({ code: "custom", path: ["endsAt"], message: "O fim precisa ser depois do início" })
        }
    })

type DayHoursDialogProps = {
    date: string
    holidays: Holiday[]
    shifts: Shift[]
    hours: BusinessHours[]
    dayHours: DayHours[]
    onClose: () => void
}

export function DayHoursDialog({ date, holidays, shifts, hours, dayHours, onClose }: DayHoursDialogProps) {
    const save = useSave()
    const current = hoursOf(date, isHoliday(date, holidays, shifts), hours, dayHours)
    const changed = dayHours.some((o) => o.date === date)
    const form = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: { open: !!current, startsAt: current?.startsAt ?? "", endsAt: current?.endsAt ?? "" },
    })
    const open = useWatch({ control: form.control, name: "open" })
    const url = `/settings/day-hours/${date}`

    return (
        <FormDialog
            title={`Expediente de ${formatDate(date)}`}
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            onSubmit={form.handleSubmit(async ({ open: opens, startsAt, endsAt }) => {
                const body = opens ? { startsAt, endsAt } : { startsAt: null, endsAt: null }
                if (await save("put", url, body, "Horário do dia salvo")) onClose()
            })}
        >
            <div className="flex items-center justify-between text-sm">
                <span>Tem atendimento</span>
                <Switch
                    checked={open}
                    onCheckedChange={(checked) => form.setValue("open", checked)}
                    aria-label="Tem atendimento"
                />
            </div>
            {open ? (
                <div className="grid grid-cols-2 items-start gap-3">
                    <FormTextField control={form.control} name="startsAt" label="Das" type="time" />
                    <FormTextField control={form.control} name="endsAt" label="Até" type="time" />
                </div>
            ) : null}
            <p className="text-muted-foreground text-xs">Vale só para essa data.</p>
            {changed ? (
                <Button
                    type="button"
                    variant="link"
                    className="self-start px-0"
                    onClick={async () => {
                        if (await save("delete", url, undefined, "Voltou ao horário normal")) onClose()
                    }}
                >
                    Voltar ao horário normal
                </Button>
            ) : null}
        </FormDialog>
    )
}
