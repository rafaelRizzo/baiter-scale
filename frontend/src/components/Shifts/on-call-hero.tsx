// Destaque do próximo dia com gente de sobre aviso, na ordem dos horários.

import { DateBlock } from "@/components/shared/display/date-block"
import { Badge } from "@/components/ui/badge"
import type { Shift, TimeOff } from "@/hooks/use-data"
import { daysBetween, formatDate, formatRange, today, weekday } from "@/lib/format"
import { HeroPerson } from "./hero-person"
import type { CalendarPerson } from "./shift-calendar"

type OnCallHeroProps = { shifts: Shift[]; collaborators: CalendarPerson[]; timeOff?: TimeOff[] }

export function OnCallHero({ shifts, collaborators, timeOff = [] }: OnCallHeroProps) {
    const now = today()
    const calls = shifts.filter((s) => s.type === "on_call" && s.date >= now)
    const date = calls.map((s) => s.date).sort()[0]
    if (!date) return null

    const wait = daysBetween(now, date)
    const day = calls
        .filter((s) => s.date === date)
        .sort((a, b) => (a.ranges[0]?.startsAt ?? "").localeCompare(b.ranges[0]?.startsAt ?? ""))

    return (
        <section aria-label="Próximo sobre aviso" className="bg-card flex flex-col gap-4 rounded-xl border p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 className="font-medium">Próximo sobre aviso</h2>
                <Badge variant="secondary">
                    {wait === 0 ? "Hoje" : wait === 1 ? "Amanhã" : `Daqui a ${wait} dias`}
                </Badge>
            </div>
            <div className="flex items-center gap-4">
                <DateBlock date={date} />
                <div className="min-w-0">
                    <p className="text-lg leading-tight font-semibold first-letter:uppercase">{weekday(date)}</p>
                    <p className="text-muted-foreground text-sm">{formatDate(date)}</p>
                </div>
            </div>
            <ul className="space-y-2">
                {day.map((shift) => {
                    const person = collaborators.find((c) => c.id === shift.collaboratorId)
                    return person ? (
                        <HeroPerson
                            key={shift.id}
                            person={person}
                            detail={shift.ranges.map((r) => formatRange(r.startsAt, r.endsAt)).join(", ")}
                            timeOff={timeOff}
                        />
                    ) : null
                })}
            </ul>
        </section>
    )
}
