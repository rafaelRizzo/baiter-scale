// Calendário com a troca de mês: usado na escala e na página pública.
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState } from "react"
import { AnimatedTabs } from "@/components/shared/layout/animated-tabs"
import { Button } from "@/components/ui/button"
import type { BusinessHours, DayHours, Holiday, Shift, TimeOff } from "@/hooks/use-data"
import { addMonths } from "@/lib/calendar"
import { today } from "@/lib/format"
import { cn } from "@/lib/utils"
import { type CalendarPerson, ShiftCalendar } from "./shift-calendar"

type MonthCalendarProps = {
    month: string
    onMonthChange: (month: string) => void
    shifts: Shift[]
    collaborators: CalendarPerson[]
    holidays?: Holiday[]
    timeOff?: TimeOff[]
    hours?: BusinessHours[]
    dayHours?: DayHours[]
    onEditHours?: (date: string) => void
    onPickDate?: (date: string) => void
    compact?: boolean
}

const VIEW_KEY = "calendario-modo"
const VIEWS = [
    { value: "compact", label: "Compacto" },
    { value: "full", label: "Expandido" },
]

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })

export function MonthCalendar({ month, onMonthChange, ...calendar }: MonthCalendarProps) {
    // de que lado o mês novo entra; 0 antes da primeira navegação
    const [direction, setDirection] = useState(0)
    // a escolha fica guardada no navegador
    const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) ?? "full")
    const dots = view === "compact"
    const now = today().slice(0, 7)
    const goTo = (next: string) => {
        setDirection(next > month ? 1 : -1)
        onMonthChange(next)
    }

    return (
        <section aria-label="Calendário" className="space-y-3">
            {/* mês à esquerda, navegação à direita: a linha acompanha a largura da grade */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold first-letter:uppercase">
                    {monthName.format(new Date(`${month}-01T00:00:00Z`))}
                </h2>
                <div className="flex items-center gap-2">
                    <div className="max-sm:hidden">
                        <AnimatedTabs
                            value={view}
                            items={VIEWS}
                            onValueChange={(value) => {
                                setView(value)
                                localStorage.setItem(VIEW_KEY, value)
                            }}
                        />
                    </div>
                    {month !== now ? (
                        <Button variant="ghost" size="lg" onClick={() => goTo(now)}>
                            Ir para hoje
                        </Button>
                    ) : null}
                    <Button
                        variant="outline"
                        size="icon-lg"
                        aria-label="Mês anterior"
                        onClick={() => goTo(addMonths(month, -1))}
                    >
                        <ChevronLeftIcon />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon-lg"
                        aria-label="Próximo mês"
                        onClick={() => goTo(addMonths(month, 1))}
                    >
                        <ChevronRightIcon />
                    </Button>
                </div>
            </div>
            <div className="overflow-hidden">
                <div
                    key={month}
                    className={cn(
                        // só desliza: esmaecer do zero fazia o calendário piscar
                        "animate-in duration-200 ease-out",
                        direction > 0 && "slide-in-from-right-6",
                        direction < 0 && "slide-in-from-left-6",
                    )}
                >
                    <ShiftCalendar month={month} {...calendar} dots={dots} />
                </div>
            </div>
        </section>
    )
}
