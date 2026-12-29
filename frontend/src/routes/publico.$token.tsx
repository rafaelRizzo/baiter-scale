// Escala aberta, sem login: o código no endereço é a chave.
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { HolidayHero } from "@/components/Shifts/holiday-hero"
import { MonthCalendar } from "@/components/Shifts/month-calendar"
import { OnCallHero } from "@/components/Shifts/on-call-hero"
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { usePublicSchedule } from "@/hooks/use-data"
import { today } from "@/lib/format"

export const Route = createFileRoute("/publico/$token")({ component: PublicSchedulePage })

function PublicSchedulePage() {
    const { token } = Route.useParams()
    const { data, isError } = usePublicSchedule(token)
    const [chosen, setChosen] = useState<string | null>(null)

    const now = today()

    return (
        <ScrollArea className="h-svh">
            <header className="bg-card sticky top-0 z-20 border-b">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
                    <div className="flex items-center gap-2">
                        <img src="/logo.svg" alt="" className="size-8" />
                        <h1 className="text-xl font-semibold">BAITER scale</h1>
                    </div>
                    <AnimatedThemeToggler />
                </div>
            </header>
            {/* 4rem + 1px é o cabeçalho: o conteúdo fica no meio do que sobra da tela */}
            <main className="mx-auto flex min-h-[calc(100svh-4rem-1px)] max-w-7xl flex-col justify-center px-4 py-6 sm:px-8 sm:py-8">
                {data ? (
                    // no celular: destaques e calendário; em tela larga, calendário à esquerda
                    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                        <div className="space-y-6 lg:col-start-2">
                            <OnCallHero shifts={data.shifts} collaborators={data.people} timeOff={data.timeOff} />
                            <HolidayHero
                                shifts={data.shifts}
                                collaborators={data.people}
                                holidays={data.holidays}
                                timeOff={data.timeOff}
                            />
                        </div>
                        {/* aqui quem chega quer ver o que vem, por isso abre no mês atual */}
                        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                            <MonthCalendar
                                compact
                                month={chosen ?? now.slice(0, 7)}
                                onMonthChange={setChosen}
                                shifts={data.shifts}
                                collaborators={data.people}
                                holidays={data.holidays}
                                timeOff={data.timeOff}
                                hours={data.hours}
                                dayHours={data.dayHours}
                            />
                        </div>
                    </div>
                ) : isError ? (
                    <p>Este link não vale mais. Peça o endereço atual a quem administra a escala.</p>
                ) : (
                    <Skeleton className="h-96 w-full" />
                )}
            </main>
        </ScrollArea>
    )
}
