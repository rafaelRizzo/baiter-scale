// Horário de atendimento de cada dia; dia desligado fica sem atendimento.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { type BusinessHours, type DayKind, dayLabels } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"

const days = Object.keys(dayLabels) as DayKind[]

export function HoursForm({ hours }: { hours: BusinessHours[] }) {
    const save = useSave()
    const [saving, setSaving] = useState(false)
    const [week, setWeek] = useState(() =>
        days.map((day) => {
            const saved = hours.find((h) => h.day === day)
            return { day, open: !!saved, startsAt: saved?.startsAt ?? "08:00", endsAt: saved?.endsAt ?? "18:00" }
        }),
    )
    const change = (day: DayKind, next: Partial<(typeof week)[number]>) =>
        setWeek((rows) => rows.map((row) => (row.day === day ? { ...row, ...next } : row)))

    return (
        <form
            onSubmit={async (event) => {
                event.preventDefault()
                setSaving(true)
                const body = {
                    hours: week.filter((r) => r.open).map(({ open: _, ...row }) => row),
                }
                await save("put", "/settings/hours", body, "Horários salvos")
                setSaving(false)
            }}
        >
            <ul className="divide-y">
                {week.map(({ day, open, startsAt, endsAt }) => (
                    <li key={day} className="flex min-h-12 flex-wrap items-center gap-2 py-2 first:pt-0">
                        {/* no celular o dia ocupa a linha e os dois horários ficam juntos embaixo */}
                        <div className="flex w-full items-center justify-between sm:mr-2 sm:w-36">
                            <span className="text-sm">{dayLabels[day]}</span>
                            <Switch
                                checked={open}
                                onCheckedChange={(checked) => change(day, { open: checked })}
                                aria-label={`Atende ${dayLabels[day]}`}
                            />
                        </div>
                        {open ? (
                            <>
                                <Input
                                    type="time"
                                    aria-label={`Início ${dayLabels[day]}`}
                                    className="w-28"
                                    value={startsAt}
                                    onChange={(e) => change(day, { startsAt: e.target.value })}
                                    required
                                />
                                <Input
                                    type="time"
                                    aria-label={`Fim ${dayLabels[day]}`}
                                    className="w-28"
                                    value={endsAt}
                                    min={startsAt}
                                    onChange={(e) => change(day, { endsAt: e.target.value })}
                                    required
                                />
                            </>
                        ) : (
                            <span className="text-muted-foreground text-sm">Sem atendimento</span>
                        )}
                    </li>
                ))}
            </ul>
            <div className="flex justify-end pt-3">
                <Button type="submit" disabled={saving}>
                    {saving ? "Salvando..." : "Salvar horários"}
                </Button>
            </div>
        </form>
    )
}
