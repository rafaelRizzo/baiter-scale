// Celular: tudo sobre o dia tocado no calendário, com nomes por extenso.

import type { CalendarDay, CalendarPerson } from "@/components/Shifts/shift-calendar"
import { ToneBadge } from "@/components/shared/badges/tone-badge"
import { PersonAvatar } from "@/components/shared/display/person"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDate, formatRange, offLabel, weekday } from "@/lib/format"
import { cn } from "@/lib/utils"

function Row({ person, detail }: { person: CalendarPerson; detail?: string }) {
    return (
        <li className="bg-muted/50 flex items-center gap-3 rounded-xl p-2 pr-3">
            <PersonAvatar person={person} className="size-8" />
            <span className="min-w-0 truncate font-medium">{person.name}</span>
            {detail ? <span className="text-muted-foreground ml-auto text-sm tabular-nums">{detail}</span> : null}
        </li>
    )
}

type DayDetailProps = {
    className?: string
    day: CalendarDay
    onPickDate?: (date: string) => void
    onEditHours?: (date: string) => void
}

export function DayDetail({ className, day, onPickDate, onEditHours }: DayDetailProps) {
    const { date, holidayName, expedientText, showExpedient, scheduled, onCall, usual, off, taken, unassigned } = day
    return (
        <section
            aria-live="polite"
            className={cn(
                "bg-card animate-in fade-in slide-in-from-top-3 rounded-2xl border p-4 duration-300 motion-reduce:animate-none",
                className,
            )}
        >
            {/* a key refaz a entrada do conteúdo a cada dia clicado */}
            <div
                key={date}
                className="animate-in fade-in slide-in-from-bottom-1 space-y-4 duration-200 motion-reduce:animate-none"
            >
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg leading-tight font-semibold first-letter:uppercase">{weekday(date)}</h3>
                        <p className="text-muted-foreground text-sm tabular-nums">{formatDate(date)}</p>
                    </div>
                    {showExpedient ? <Badge variant="secondary">{expedientText}</Badge> : null}
                </div>
                {holidayName ? <ToneBadge tone="warning">{holidayName}</ToneBadge> : null}
                {unassigned ? <p className="text-sm text-amber-600 dark:text-amber-400">Sem escala</p> : null}
                {scheduled.length || usual.length ? (
                    <div className="space-y-2">
                        <p className="text-muted-foreground text-xs font-medium">Trabalha</p>
                        <ul className="space-y-2">
                            {scheduled.map(({ person, ranges }) => (
                                <Row
                                    key={person.id}
                                    person={person}
                                    detail={ranges.map((r) => formatRange(r.startsAt, r.endsAt)).join(", ")}
                                />
                            ))}
                            {usual.map((person) => (
                                <Row key={person.id} person={person} />
                            ))}
                        </ul>
                    </div>
                ) : null}
                {onCall.length ? (
                    <div className="space-y-2">
                        <p className="text-muted-foreground text-xs font-medium">Sobre aviso</p>
                        <ul className="space-y-2">
                            {onCall.map(({ person, ranges }) => (
                                <Row
                                    key={person.id}
                                    person={person}
                                    detail={ranges.map((r) => formatRange(r.startsAt, r.endsAt)).join(", ")}
                                />
                            ))}
                        </ul>
                    </div>
                ) : null}
                {off.length || taken.length ? (
                    <div className="space-y-2">
                        <p className="text-muted-foreground text-xs font-medium">Folga</p>
                        <ul className="space-y-2 opacity-60 grayscale">
                            {off.map((person) => (
                                <Row key={person.id} person={person} />
                            ))}
                            {taken.map(({ person, item }, index) => (
                                <Row
                                    // biome-ignore lint/suspicious/noArrayIndexKey: pode haver duas iguais
                                    key={`${person.id}-${index}`}
                                    person={person}
                                    detail={
                                        item.startsAt && item.endsAt
                                            ? formatRange(item.startsAt, item.endsAt)
                                            : offLabel(item)
                                    }
                                />
                            ))}
                        </ul>
                    </div>
                ) : null}
                {onPickDate || onEditHours ? (
                    <div className="flex flex-wrap gap-2">
                        {onPickDate ? (
                            <Button onClick={() => onPickDate(date)}>
                                {scheduled.length || onCall.length || taken.length
                                    ? "Editar ou escalar"
                                    : "Escalar alguém"}
                            </Button>
                        ) : null}
                        {onEditHours ? (
                            <Button variant="outline" onClick={() => onEditHours(date)}>
                                Trocar horário
                            </Button>
                        ) : null}
                    </div>
                ) : null}
            </div>
        </section>
    )
}
