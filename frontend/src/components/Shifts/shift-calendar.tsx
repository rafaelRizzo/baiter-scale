// Calendário mensal: quem trabalha e quem folga em cada dia, e quais sábados estão sem ninguém.
import { useState } from "react"
import { DayDetail } from "@/components/Shifts/day-detail"
import { ToneBadge } from "@/components/shared/badges/tone-badge"
import { PersonAvatar } from "@/components/shared/display/person"
import { AvatarGroup } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { BusinessHours, Collaborator, DayHours, Holiday, Shift, TimeOff } from "@/hooks/use-data"
import { dayTeam, hoursOf, isHoliday, monthDays, WEEKDAYS, weekdayIndex } from "@/lib/calendar"
import { formatDate, formatRange, offLabel, today } from "@/lib/format"
import { personColor, personDot, personRing } from "@/lib/person-color"
import { cn } from "@/lib/utils"
import { DayDots } from "./day-dots"

export type CalendarPerson = Pick<Collaborator, "id" | "name" | "color" | "status" | "offDays"> & {
    avatarUrl?: string | null
}

type ShiftCalendarProps = {
    month: string
    shifts: Shift[]
    collaborators: CalendarPerson[]
    holidays?: Holiday[]
    timeOff?: TimeOff[]
    hours?: BusinessHours[]
    dayHours?: DayHours[]
    // presente só para o admin: clicar no horário troca o expediente daquela data
    onEditHours?: (date: string) => void
    // presente só para o admin: clicar no dia abre o que há nele, ou uma escala nova
    onPickDate?: (date: string) => void
    // dias mais baixos, para o mês caber na tela (página pública)
    compact?: boolean
    // modo pontinhos também no computador (no celular é sempre assim)
    dots?: boolean
}

// foto (ou iniciais) e nome; no celular sobra só o avatar
function Name({ person }: { person: CalendarPerson }) {
    return (
        <span className="inline-flex max-w-full items-center gap-1 align-middle">
            <PersonAvatar person={person} className="size-4 text-[0.5rem] ring-1 ring-current/30" />
            <span className="min-w-0 truncate max-sm:sr-only">{person.name}</span>
        </span>
    )
}

// avatares sobrepostos; o nome aparece no balão ao passar o mouse ou focar
type PeopleProps = { people: CalendarPerson[]; label: string; className?: string; onClick?: () => void }

function People({ people, label, className, onClick }: PeopleProps) {
    return (
        <AvatarGroup className={cn("pointer-events-none relative flex-wrap -space-x-1.5", className)}>
            {people.map((person) => (
                <Tooltip key={person.id}>
                    <TooltipTrigger
                        aria-label={`${label}: ${person.name}`}
                        onClick={onClick}
                        className="bg-background ring-background focus-visible:outline-ring pointer-events-auto relative inline-flex rounded-full ring-2 hover:z-10 focus-visible:z-10 focus-visible:outline-2"
                    >
                        <PersonAvatar person={person} className="size-5 text-[0.5rem] sm:size-6 sm:text-[0.625rem]" />
                    </TooltipTrigger>
                    <TooltipContent>
                        {person.name} · {label}
                    </TooltipContent>
                </Tooltip>
            ))}
        </AvatarGroup>
    )
}

export type CalendarDay = {
    date: string
    holidayName?: string
    holiday: boolean
    changed: boolean
    scheduled: { person: CalendarPerson; ranges: Shift["ranges"] }[]
    // de sobre aviso: fica de prontidão, sem contar hora
    onCall: { person: CalendarPerson; ranges: Shift["ranges"] }[]
    usual: CalendarPerson[]
    off: CalendarPerson[]
    taken: { person: CalendarPerson; item: TimeOff }[]
    unassigned: boolean
    expedientText: string
    showExpedient: boolean
}

export function ShiftCalendar({
    month,
    shifts,
    collaborators,
    holidays = [],
    timeOff = [],
    hours = [],
    dayHours = [],
    onEditHours,
    onPickDate,
    compact,
    dots: small,
}: ShiftCalendarProps) {
    const [picked, setPicked] = useState<string | null>(null)
    // legenda: clicar mostra só aquela pessoa, clicar de novo volta a mostrar todos
    const [focus, setFocus] = useState<string | null>(null)
    const focused = (person: CalendarPerson) => !focus || person.id === focus
    const now = today()
    const days = monthDays(month)
    const leading = weekdayIndex(days[0] as string)
    const blanks = (count: number, prefix: string) =>
        Array.from({ length: count }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: células vazias fixas
            <div key={`${prefix}${i}`} className={cn("bg-background max-sm:bg-card", small && "bg-card")} />
        ))

    const describeDay = (date: string): CalendarDay => {
        const calls = shifts.filter((s) => s.date === date && s.type === "on_call")
        const { scheduled, regular, off } = dayTeam(
            date,
            shifts.filter((s) => s.type !== "on_call"),
            collaborators,
            now,
            timeOff,
        )
        const onCall = collaborators.flatMap((person) => {
            const ranges = calls.filter((s) => s.collaboratorId === person.id).flatMap((s) => s.ranges)
            return calls.some((s) => s.collaboratorId === person.id) ? [{ person, ranges }] : []
        })
        const holidayName = holidays.find((h) => h.date === date)?.name
        const holiday = isHoliday(date, holidays, shifts)
        const expedient = hoursOf(date, holiday, hours, dayHours)
        // sem expediente no dia, só aparece quem foi escalado (hours vazio: ainda carregando)
        const closed = hours.length > 0 && !expedient
        const weekday = weekdayIndex(date)
        // feriado em domingo não pede ninguém
        const needsSomeone = weekday === 6 || (!!holidayName && weekday !== 0)
        // em feriado só trabalha quem foi escalado
        // quem entra de sobre aviso depois da abertura ainda faz o expediente normal antes
        const usual =
            holiday || closed
                ? []
                : regular.filter((p) => {
                      const call = onCall.find((c) => c.person.id === p.id)
                      return !call || (!!expedient && (call.ranges[0]?.startsAt ?? "") > expedient.startsAt)
                  })
        const changed = dayHours.some((o) => o.date === date)
        return {
            date,
            holidayName,
            holiday,
            usual,
            onCall,
            off: off.filter((p) => !onCall.some((c) => c.person.id === p.id)),
            changed,
            scheduled: scheduled.map((person) => ({
                person,
                ranges: shifts
                    .filter((s) => s.date === date && s.collaboratorId === person.id)
                    .flatMap((s) => s.ranges),
            })),
            taken: timeOff
                .filter((t) => t.date === date)
                .flatMap((item) => {
                    const person = collaborators.find((c) => c.id === item.collaboratorId)
                    return person ? [{ person, item }] : []
                }),
            unassigned: needsSomeone && !closed && !scheduled.length && !onCall.length && !usual.length && date >= now,
            expedientText: expedient
                ? formatRange(expedient.startsAt, expedient.endsAt)
                : onCall.length
                  ? "Sobre aviso"
                  : "Fechado",
            // dia sem expediente na semana só mostra algo se foi fechado à mão
            showExpedient: !!expedient || changed,
        }
    }
    // dia aberto no detalhe do celular; ao trocar de mês volta para hoje ou o dia 1
    const active = picked?.startsWith(month) ? picked : now.startsWith(month) ? now : (days[0] as string)

    return (
        <div className="space-y-3">
            {/* no escuro --border é translúcido e somaria com o fundo da grade: cor fixa, igual à dos cartões */}
            <div
                className={cn(
                    "bg-border max-sm:bg-card grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-clip-padding max-sm:gap-0 max-sm:rounded-2xl max-sm:p-1.5 dark:border-[#2e2e2e]",
                    small && "bg-card gap-0 rounded-2xl p-1.5",
                )}
            >
                {WEEKDAYS.map((day) => (
                    <div key={day} className="bg-card text-muted-foreground py-2 text-center text-xs font-medium">
                        {day}
                    </div>
                ))}
                {blanks(leading, "before")}
                {days.map((date) => {
                    const full = describeDay(date)
                    const day = {
                        ...full,
                        scheduled: full.scheduled.filter(({ person }) => focused(person)),
                        usual: full.usual.filter(focused),
                        onCall: full.onCall.filter(({ person }) => focused(person)),
                        off: full.off.filter(focused),
                        taken: full.taken.filter(({ person }) => focused(person)),
                    }
                    const { scheduled, onCall, usual, off, taken, holidayName, holiday, unassigned } = day
                    const { expedientText, showExpedient } = day
                    const dots = [...scheduled.map((s) => s.person), ...usual]
                    const pick = onPickDate && (() => onPickDate(date))
                    const expedientClass = cn(
                        "relative self-start text-[0.625rem] tabular-nums",
                        day.changed ? "font-semibold text-amber-600 dark:text-amber-400" : "text-muted-foreground",
                    )
                    // quem está no mesmo horário de sobre aviso divide o mesmo quadro
                    const callsByTime = new Map<string, CalendarPerson[]>()
                    for (const { person, ranges } of onCall) {
                        const time = ranges.map((r) => formatRange(r.startsAt, r.endsAt)).join(", ")
                        callsByTime.set(time, [...(callsByTime.get(time) ?? []), person])
                    }
                    const summary =
                        [
                            holidayName,
                            showExpedient ? expedientText : null,
                            dots.length ? `Trabalha: ${dots.map((p) => p.name).join(", ")}` : null,
                            onCall.length ? `Sobre aviso: ${onCall.map((c) => c.person.name).join(", ")}` : null,
                            unassigned ? "Sem escala" : null,
                        ]
                            .filter(Boolean)
                            .join(" · ") || "Sem atendimento"
                    const face = (
                        <>
                            <span
                                className={cn(
                                    "text-muted-foreground text-sm tabular-nums",
                                    focus && !dots.length && !onCall.length && "opacity-40",
                                    holiday && "font-semibold text-amber-600 dark:text-amber-400",
                                    date === now &&
                                        "bg-primary text-primary-foreground inline-flex size-6 items-center justify-center rounded-full font-semibold",
                                )}
                            >
                                {Number(date.slice(8))}
                            </span>
                            <DayDots
                                working={dots}
                                onCall={onCall.map((o) => o.person)}
                                unassigned={Boolean(unassigned)}
                            />
                        </>
                    )
                    return (
                        <div
                            key={date}
                            className={cn(
                                "bg-background max-sm:bg-card relative flex min-h-12 min-w-0 flex-col gap-1.5 sm:min-h-16 sm:p-2",
                                !compact && !small && "sm:min-h-24",
                                small && "bg-card sm:min-h-14 sm:p-0",
                                holiday && "bg-card",
                            )}
                        >
                            <button
                                type="button"
                                aria-label={`Ver ${formatDate(date)}`}
                                aria-pressed={date === active}
                                onClick={() => setPicked(date)}
                                className="aria-pressed:bg-muted focus-visible:ring-ring absolute inset-0.5 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl focus-visible:ring-2 sm:hidden"
                            >
                                {face}
                            </button>
                            {small ? (
                                // no computador os nomes vêm no balão; clicar abre o detalhe embaixo, clicar de novo fecha
                                <Tooltip>
                                    <TooltipTrigger
                                        aria-label={`${formatDate(date)}: ${summary}`}
                                        aria-pressed={date === picked}
                                        onClick={() => setPicked(date === picked ? null : date)}
                                        className="hover:bg-muted/50 aria-pressed:bg-muted focus-visible:ring-ring absolute inset-0.5 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl transition-[scale,background-color] focus-visible:ring-2 active:scale-95 max-sm:hidden"
                                    >
                                        {face}
                                    </TooltipTrigger>
                                    <TooltipContent className="flex-col items-start gap-1">
                                        <span className="font-semibold">
                                            {[formatDate(date), showExpedient ? expedientText : null]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </span>
                                        {holidayName ? <span>{holidayName}</span> : null}
                                        {dots.map((person) => (
                                            <span key={person.id} className="flex items-center gap-1.5">
                                                <span
                                                    aria-hidden
                                                    className={cn("size-2 rounded-full", personDot(person.color))}
                                                />
                                                {person.name}
                                                {scheduled
                                                    .find((s) => s.person.id === person.id)
                                                    ?.ranges.map((r) => ` ${formatRange(r.startsAt, r.endsAt)}`)}
                                            </span>
                                        ))}
                                        {onCall.map(({ person, ranges }) => (
                                            <span key={`call-${person.id}`} className="flex items-center gap-1.5">
                                                <span
                                                    aria-hidden
                                                    className={cn(
                                                        "size-2 rounded-full border",
                                                        personRing(person.color),
                                                    )}
                                                />
                                                {person.name} sobre aviso
                                                {ranges.map((r) => ` ${formatRange(r.startsAt, r.endsAt)}`)}
                                            </span>
                                        ))}
                                        {unassigned ? <span>Sem escala</span> : null}
                                        {off.length ? (
                                            <span className="opacity-60">
                                                Folga: {off.map((p) => p.name).join(", ")}
                                            </span>
                                        ) : null}
                                    </TooltipContent>
                                </Tooltip>
                            ) : null}
                            <div className={small ? "hidden" : "contents max-sm:hidden"}>
                                {onPickDate ? (
                                    <button
                                        type="button"
                                        aria-label={`Abrir ${formatDate(date)}`}
                                        onClick={() => onPickDate(date)}
                                        className="hover:bg-muted/40 focus-visible:ring-ring absolute inset-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-inset"
                                    />
                                ) : null}
                                <div className="pointer-events-none relative flex flex-wrap items-center justify-between gap-0.5">
                                    <span
                                        className={cn(
                                            "text-muted-foreground text-xs tabular-nums",
                                            holiday && "font-semibold text-amber-600 dark:text-amber-400",
                                            date === now &&
                                                "bg-primary text-primary-foreground inline-flex size-5 items-center justify-center rounded-full font-semibold",
                                        )}
                                    >
                                        {Number(date.slice(8))}
                                    </span>
                                    {holiday ? (
                                        <ToneBadge
                                            tone="warning"
                                            className={cn(
                                                "hidden sm:inline-flex",
                                                // nome comprido desce para a linha de baixo e quebra em até três linhas
                                                holidayName &&
                                                    "h-auto w-full justify-start rounded-md px-1 py-0.5 whitespace-normal",
                                            )}
                                        >
                                            <span
                                                className="line-clamp-3 min-w-0 leading-tight break-words hyphens-auto"
                                                title={holidayName}
                                            >
                                                {holidayName ?? "Feriado"}
                                            </span>
                                        </ToneBadge>
                                    ) : null}
                                    {holidayName ? <span className="sr-only sm:hidden">{holidayName}</span> : null}
                                </div>
                                {onEditHours ? (
                                    <button
                                        type="button"
                                        aria-label={`Trocar expediente de ${formatDate(date)}: ${expedientText}`}
                                        onClick={() => onEditHours(date)}
                                        className={cn(
                                            expedientClass,
                                            "hover:text-foreground cursor-pointer underline-offset-2 hover:underline",
                                        )}
                                    >
                                        {showExpedient ? expedientText : "+ horário"}
                                    </button>
                                ) : showExpedient ? (
                                    <span className={cn(expedientClass, "pointer-events-none")}>{expedientText}</span>
                                ) : null}
                                {/* escalado ganha selo largo; o expediente normal vira um grupo de avatares */}
                                {scheduled.map(({ person, ranges }) => {
                                    return (
                                        <span
                                            key={person.id}
                                            className={cn(
                                                "pointer-events-none relative w-full truncate rounded-md px-1.5 py-1 text-xs font-semibold",
                                                personColor(person.color),
                                            )}
                                        >
                                            <Name person={person} />
                                            {ranges.map((r) => (
                                                <span
                                                    key={`${r.startsAt}-${r.endsAt}`}
                                                    className="sr-only font-medium tabular-nums sm:not-sr-only sm:block sm:whitespace-nowrap"
                                                >
                                                    {formatRange(r.startsAt, r.endsAt)}
                                                </span>
                                            ))}
                                        </span>
                                    )
                                })}
                                {usual.length ? <People people={usual} label="Trabalha" onClick={pick} /> : null}
                                {[...callsByTime].map(([time, people]) => (
                                    <span
                                        key={time}
                                        className="pointer-events-none relative flex flex-col items-start gap-1 rounded-md border border-dashed p-1.5"
                                    >
                                        <span className="text-muted-foreground pointer-events-none text-[0.625rem] font-medium">
                                            Sobre aviso <span className="whitespace-nowrap tabular-nums">{time}</span>
                                        </span>
                                        <People people={people} label={`Sobre aviso ${time}`} onClick={pick} />
                                    </span>
                                ))}
                                {taken.map(({ person, item }, index) => {
                                    return (
                                        <span
                                            // biome-ignore lint/suspicious/noArrayIndexKey: pode haver duas iguais
                                            key={`${item.collaboratorId}-${index}`}
                                            className="text-muted-foreground pointer-events-none relative rounded border border-dashed px-1 py-0.5 text-[0.625rem] font-medium"
                                        >
                                            <Name person={person} />
                                            <span className="sr-only sm:not-sr-only">
                                                {" "}
                                                {item.startsAt && item.endsAt ? (
                                                    <>
                                                        folga{" "}
                                                        <span className="whitespace-nowrap">
                                                            {formatRange(item.startsAt, item.endsAt)}
                                                        </span>
                                                    </>
                                                ) : (
                                                    offLabel(item)
                                                )}
                                            </span>
                                        </span>
                                    )
                                })}
                                {unassigned ? (
                                    <ToneBadge tone="warning" className="pointer-events-none relative w-full">
                                        Sem escala
                                    </ToneBadge>
                                ) : null}
                                {off.length ? (
                                    <span className="text-muted-foreground pointer-events-none relative mt-auto flex flex-wrap items-center gap-1 text-[0.625rem]">
                                        <span aria-hidden className="hidden sm:inline">
                                            Folga
                                        </span>
                                        <People
                                            people={off}
                                            label="Folga"
                                            className="opacity-60 grayscale"
                                            onClick={pick}
                                        />
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    )
                })}
                {blanks((7 - ((leading + days.length) % 7)) % 7, "after")}
            </div>
            <ul className="flex flex-wrap justify-center gap-2">
                {collaborators
                    .filter((c) => c.status === "active")
                    .map((c) => (
                        <li key={c.id}>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                aria-pressed={focus === c.id}
                                onClick={() => setFocus(focus === c.id ? null : c.id)}
                                className="aria-pressed:bg-muted aria-pressed:border-foreground/40 rounded-full"
                            >
                                <span aria-hidden className={cn("size-2 rounded-full", personDot(c.color))} />
                                {c.name}
                            </Button>
                        </li>
                    ))}
            </ul>
            <DayDetail
                // no computador só aparece no modo compacto, depois de clicar num dia
                className={small && picked?.startsWith(month) ? undefined : "sm:hidden"}
                day={describeDay(active)}
                onPickDate={onPickDate}
                onEditHours={onEditHours}
            />
        </div>
    )
}
