// Linha de uma pessoa nos destaques: avatar, nome, próxima folga marcada e horário.
import { PersonAvatar } from "@/components/shared/display/person"
import type { TimeOff } from "@/hooks/use-data"
import { formatDate, formatRange, offLabel, today, weekday } from "@/lib/format"
import type { CalendarPerson } from "./shift-calendar"

type HeroPersonProps = { person: CalendarPerson; detail: string; timeOff: TimeOff[] }

export function HeroPerson({ person, detail, timeOff }: HeroPersonProps) {
    const now = today()
    // só folga lançada; a fixa da semana não conta
    const next = timeOff
        .filter((t) => t.collaboratorId === person.id && t.date >= now)
        .sort((a, b) => a.date.localeCompare(b.date))[0]

    return (
        <li className="bg-muted/50 flex items-center gap-3 rounded-xl p-2 pr-3">
            <PersonAvatar person={person} />
            <div className="min-w-0">
                <p className="truncate font-medium">{person.name}</p>
                {next ? (
                    <p className="text-muted-foreground text-xs">
                        Próxima folga: {weekday(next.date)}, {formatDate(next.date)}
                        {next.startsAt && next.endsAt
                            ? ` (${formatRange(next.startsAt, next.endsAt)})`
                            : next.half
                              ? ` (${offLabel(next)})`
                              : ""}
                    </p>
                ) : null}
            </div>
            <span className="text-muted-foreground ml-auto shrink-0 text-sm tabular-nums">{detail}</span>
        </li>
    )
}
