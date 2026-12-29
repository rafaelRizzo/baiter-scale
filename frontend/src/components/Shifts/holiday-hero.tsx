// Destaque de quem está escalado no próximo feriado. Folga fixa não entra na conta.

import { TriangleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"
import { DateBlock } from "@/components/shared/display/date-block"
import { Badge } from "@/components/ui/badge"
import type { Holiday, Shift, TimeOff } from "@/hooks/use-data"
import { nextHoliday } from "@/lib/calendar"
import { daysBetween, formatDate, formatRange, today, weekday } from "@/lib/format"
import { HeroPerson } from "./hero-person"
import type { CalendarPerson } from "./shift-calendar"

type HolidayHeroProps = {
    shifts: Shift[]
    collaborators: CalendarPerson[]
    holidays: Holiday[]
    timeOff?: TimeOff[]
    action?: (nobody: boolean) => ReactNode
}

export function HolidayHero({ shifts, collaborators, holidays, timeOff = [], action }: HolidayHeroProps) {
    const now = today()
    const date = nextHoliday(now, holidays, shifts)
    if (!date) return null

    const wait = daysBetween(now, date)
    const name = holidays.find((h) => h.date === date)?.name
    const working = collaborators.filter((c) => shifts.some((s) => s.date === date && s.collaboratorId === c.id))

    return (
        // em coluna: quando o cartão estica junto com os vizinhos, a sobra fica antes do botão
        <section aria-label="Próximo feriado" className="bg-card flex flex-col gap-4 rounded-xl border p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 className="font-medium">Próximo feriado</h2>
                <Badge variant="secondary">
                    {wait === 0 ? "Hoje" : wait === 1 ? "Amanhã" : `Daqui a ${wait} dias`}
                </Badge>
            </div>
            <div className="flex items-center gap-4">
                <DateBlock date={date} />
                <div className="min-w-0">
                    <p className="text-lg leading-tight font-semibold">{name ?? "Feriado"}</p>
                    <p className="text-muted-foreground text-sm">
                        {weekday(date)}, {formatDate(date)}
                    </p>
                </div>
            </div>
            {working.length ? (
                <ul className="space-y-2">
                    {working.map((person) => {
                        const own = shifts.filter((s) => s.date === date && s.collaboratorId === person.id)
                        const hours = own
                            .flatMap((s) => s.ranges)
                            .map((r) => formatRange(r.startsAt, r.endsAt))
                            .join(", ")
                        return (
                            <HeroPerson
                                key={person.id}
                                person={person}
                                detail={own.some((s) => s.type === "on_call") ? `${hours} · sobre aviso` : hours}
                                timeOff={timeOff}
                            />
                        )
                    })}
                </ul>
            ) : (
                <p className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                    <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
                    Ainda não tem ninguém escalado
                </p>
            )}
            {action ? <div className="mt-auto grid">{action(!working.length)}</div> : null}
        </section>
    )
}
