// Painel: saldo em dias de folga, próximo feriado, escalados e horários.
import { createFileRoute, Link } from "@tanstack/react-router"
import { CalendarDaysIcon, UsersIcon } from "lucide-react"
import { HolidayHero } from "@/components/Shifts/holiday-hero"
import { OnCallHero } from "@/components/Shifts/on-call-hero"
import { ShiftList } from "@/components/Shifts/shift-list"
import { PersonAvatar } from "@/components/shared/display/person"
import { ListEmpty } from "@/components/shared/feedback/list-empty"
import { PageHeader } from "@/components/shared/layout/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/use-auth"
import {
    type DayKind,
    dayLabels,
    useCollaborators,
    useHolidays,
    useSettings,
    useShifts,
    useTimeOff,
} from "@/hooks/use-data"
import { blockFills } from "@/lib/day-blocks"
import { formatDays, today } from "@/lib/format"
import { personDot } from "@/lib/person-color"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_app/")({ component: DashboardPage })

function DashboardPage() {
    const { user, isAdmin } = useAuth()
    const { data: collaborators = [], isLoading, isSuccess } = useCollaborators()
    const { data: holidays = [] } = useHolidays()
    const { data: shifts = [] } = useShifts()
    const { data: timeOff = [] } = useTimeOff()
    const { data: settings } = useSettings()
    const now = today()
    const upcoming = shifts.filter((s) => s.date >= now).slice(0, 5)
    const active = collaborators.filter((c) => c.status === "active")
    // sem nada pela frente, mostra os últimos para não esconder quem trabalhou
    const listed = upcoming.length ? upcoming : shifts.slice(-5).reverse()

    // ocupa a altura da janela para a última linha fechar a tela
    return (
        <div className="mx-auto flex max-w-6xl flex-col md:min-h-[calc(100svh-2rem)]">
            <PageHeader title={`Olá, ${user?.name ?? ""}`} />

            <div className="flex flex-1 flex-col gap-4">
                {isLoading ? <Skeleton className="h-40 w-full" /> : null}
                {isSuccess && !active.length ? (
                    <ListEmpty
                        icon={<UsersIcon />}
                        title="Nenhum colaborador ainda"
                        description="O saldo de folga de cada um aparece aqui."
                        action={
                            isAdmin ? (
                                <Link to="/colaboradores" className={buttonVariants({ size: "lg" })}>
                                    Cadastrar colaborador
                                </Link>
                            ) : null
                        }
                    />
                ) : null}
                <div className="@container">
                    <div className="grid gap-4 @[38rem]:grid-cols-3">
                        {active.map((c, index) => (
                            <Card
                                key={c.id}
                                style={{ animationDelay: `${index * 50}ms` }}
                                className="animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-300 ease-out"
                            >
                                <CardHeader className="flex flex-row flex-wrap items-center gap-x-3 gap-y-1">
                                    <PersonAvatar person={c} />
                                    <CardTitle className="text-base">{c.name}</CardTitle>
                                    {isAdmin || user?.collaboratorId === c.id ? (
                                        <Link
                                            to="/extrato"
                                            search={{ c: c.id }}
                                            className={buttonVariants({ variant: "link", className: "ml-auto" })}
                                        >
                                            Ver extrato
                                        </Link>
                                    ) : null}
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <p>
                                        <span className="text-3xl font-semibold tabular-nums">
                                            {formatDays(c.currentMinutes)}
                                        </span>
                                        <span className="text-muted-foreground block text-sm">de folga</span>
                                    </p>
                                    {/* o número acima já diz o saldo: os blocos são só o desenho dele */}
                                    <div aria-hidden className="flex min-h-11 flex-wrap gap-1.5">
                                        {blockFills(c.currentMinutes).map((fill, i) => (
                                            <span
                                                // biome-ignore lint/suspicious/noArrayIndexKey: blocos fixos
                                                key={i}
                                                className="bg-muted flex size-11 items-end overflow-hidden rounded-lg"
                                            >
                                                <span
                                                    className={cn("w-full", personDot(c.color))}
                                                    style={{ height: `${fill * 100}%` }}
                                                />
                                            </span>
                                        ))}
                                    </div>
                                    {c.projectedMinutes !== c.currentMinutes ? (
                                        <p className="text-muted-foreground text-xs">
                                            {c.projectedMinutes > c.currentMinutes ? "+" : "-"}
                                            {formatDays(Math.abs(c.projectedMinutes - c.currentMinutes))} marcado, vai a{" "}
                                            {formatDays(c.projectedMinutes)}
                                        </p>
                                    ) : null}
                                    {c.pendingCount ? (
                                        <Link
                                            to="/extrato"
                                            search={{ c: c.id, pendente: true }}
                                            className="block text-sm text-amber-500 underline-offset-4 hover:underline"
                                        >
                                            {c.pendingCount}{" "}
                                            {c.pendingCount === 1 ? "lançamento sem" : "lançamentos sem"} tipo definido
                                        </Link>
                                    ) : null}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>

                <div className="grid flex-1 gap-4 lg:grid-cols-3">
                    <div className="flex flex-col gap-4">
                        <OnCallHero shifts={shifts} collaborators={collaborators} timeOff={timeOff} />
                        <HolidayHero
                            shifts={shifts}
                            collaborators={collaborators}
                            holidays={holidays}
                            timeOff={timeOff}
                            action={(nobody) => (
                                <Link to="/escala" className={buttonVariants({ variant: "outline", size: "lg" })}>
                                    {isAdmin && nobody ? "Escalar alguém" : "Ver escala"}
                                </Link>
                            )}
                        />
                    </div>
                    <Card>
                        <CardHeader>
                            <CardTitle>{upcoming.length ? "Próximos escalados" : "Últimos escalados"}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {listed.length ? (
                                <ShiftList shifts={listed} collaborators={collaborators} />
                            ) : (
                                <ListEmpty
                                    icon={<CalendarDaysIcon />}
                                    title="Ninguém escalado ainda"
                                    description="Quem for escalado aparece aqui."
                                />
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Horários de atendimento</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="space-y-3 text-sm">
                                {settings
                                    ? (Object.keys(dayLabels) as DayKind[]).map((day) => {
                                          const h = settings.hours.find((item) => item.day === day)
                                          return (
                                              <div key={day} className="flex justify-between gap-3">
                                                  <dt className="text-muted-foreground">{dayLabels[day]}</dt>
                                                  <dd className="font-medium tabular-nums">
                                                      {h ? `${h.startsAt} às ${h.endsAt}` : "Sem atendimento"}
                                                  </dd>
                                              </div>
                                          )
                                      })
                                    : null}
                            </dl>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
