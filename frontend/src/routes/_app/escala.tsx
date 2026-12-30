// Escala de sábados e feriados: calendário do mês com a lista ao lado.
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { CalendarDaysIcon, Link2Icon, PlusIcon, UsersIcon } from "lucide-react"
import { useState } from "react"
import { z } from "zod"
import { CreditDialog } from "@/components/Shifts/credit-dialog"
import { DayDialog } from "@/components/Shifts/day-dialog"
import { DayHoursDialog } from "@/components/Shifts/day-hours-dialog"
import { MonthCalendar } from "@/components/Shifts/month-calendar"
import { PublicLinkDialog } from "@/components/Shifts/public-link-dialog"
import { ShiftDialog } from "@/components/Shifts/shift-dialog"
import { ShiftList } from "@/components/Shifts/shift-list"
import { EntryDialog } from "@/components/Statement/entry-dialog"
import { ConfirmDeleteDialog } from "@/components/shared/dialogs/confirm-delete-dialog"
import { ListEmpty } from "@/components/shared/feedback/list-empty"
import { AnimatedTabs } from "@/components/shared/layout/animated-tabs"
import { PageHeader } from "@/components/shared/layout/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/use-auth"
import {
    type Shift,
    type TimeOff,
    useCollaborators,
    useEntries,
    useHolidays,
    useSettings,
    useShifts,
    useTimeOff,
} from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { formatDate, today } from "@/lib/format"

export const Route = createFileRoute("/_app/escala")({
    validateSearch: z.object({
        mes: z
            .string()
            .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
            .optional()
            .catch(undefined),
        lista: z.literal("todas").optional().catch(undefined),
    }),
    component: ShiftsPage,
})

function ShiftsPage() {
    const { isAdmin } = useAuth()
    const save = useSave()
    const { data: shifts = [] } = useShifts()
    const { data: collaborators = [], isSuccess: peopleLoaded } = useCollaborators()
    const { data: settings } = useSettings()
    const { data: holidays = [] } = useHolidays()
    const { data: timeOff = [] } = useTimeOff()
    // sem mês no endereço, abre no mês atual
    const { mes: chosen, lista } = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const showAll = lista === "todas"
    const show = (next: { mes?: string; lista?: "todas" }) =>
        navigate({ search: (previous) => ({ ...previous, ...next }), replace: true })
    const [sharing, setSharing] = useState(false)
    const [hoursDate, setHoursDate] = useState<string | null>(null)
    const [editing, setEditing] = useState<{ shift: Shift | null; date?: string } | null>(null)
    const [deleting, setDeleting] = useState<Shift | null>(null)
    const [credit, setCredit] = useState<{ date: string; collaboratorId: string } | null>(null)

    const now = today()
    const month = chosen ?? now.slice(0, 7)
    const [editingOff, setEditingOff] = useState<TimeOff | null>(null)
    const [deletingOff, setDeletingOff] = useState<TimeOff | null>(null)
    // a folga é um lançamento do extrato: o diálogo só abre com ele carregado
    const offEntry = useEntries(editingOff?.collaboratorId).data?.find((e) => e.id === editingOff?.id)

    const nameOf = (id: string) => collaborators.find((c) => c.id === id)?.name ?? ""
    const listed = showAll ? shifts : shifts.filter((s) => s.date.startsWith(month))
    const listedOff = showAll ? timeOff : timeOff.filter((t) => t.date.startsWith(month))
    const creditNeeded =
        credit &&
        shifts.some((s) => s.date === credit.date && s.collaboratorId === credit.collaboratorId && s.creditMissing)
    const offerCredit = (date: string, collaboratorId: string) => setCredit({ date, collaboratorId })
    const actions = {
        edit: (shift: Shift) => setEditing({ shift }),
        remove: setDeleting,
        credit: (shift: Shift) => offerCredit(shift.date, shift.collaboratorId),
        editOff: setEditingOff,
        removeOff: setDeletingOff,
    }
    // dia clicado que já tem algo marcado; vazio vai direto para a escala nova
    const [day, setDay] = useState<string | null>(null)
    const dayShifts = shifts.filter((s) => s.date === day)
    const dayOff = timeOff.filter((t) => t.date === day)
    const pickDate = (date: string) =>
        [...shifts, ...timeOff].some((item) => item.date === date) ? setDay(date) : setEditing({ shift: null, date })
    // um dialog por vez: fecha o do dia antes de abrir o da ação
    const leaveDay =
        <T,>(action: (value: T) => void) =>
        (value: T) => {
            setDay(null)
            action(value)
        }

    return (
        <>
            <PageHeader
                title="Escala"
                description="Quem trabalha em cada sábado e feriado"
                actions={
                    <>
                        <Button variant="outline" size="lg" onClick={() => setSharing(true)}>
                            <Link2Icon />
                            Link público
                        </Button>
                        {isAdmin ? (
                            <Button size="lg" onClick={() => setEditing({ shift: null })}>
                                <PlusIcon />
                                Escalar alguém
                            </Button>
                        ) : null}
                    </>
                }
            />
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
                <MonthCalendar
                    month={month}
                    onMonthChange={(mes) => show({ mes })}
                    shifts={shifts}
                    collaborators={collaborators}
                    holidays={holidays}
                    timeOff={timeOff}
                    hours={settings?.hours}
                    dayHours={settings?.dayHours}
                    onEditHours={isAdmin ? setHoursDate : undefined}
                    onPickDate={isAdmin ? pickDate : undefined}
                />
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <CardTitle>Escalados</CardTitle>
                        <AnimatedTabs
                            value={showAll ? "all" : "month"}
                            onValueChange={(value) => show({ lista: value === "all" ? "todas" : undefined })}
                            items={[
                                { value: "month", label: "No mês" },
                                { value: "all", label: "Todas" },
                            ]}
                        />
                    </CardHeader>
                    <CardContent>
                        {peopleLoaded && !collaborators.length ? (
                            <ListEmpty
                                icon={<UsersIcon />}
                                title="Nenhum colaborador ainda"
                                description="Cadastre quem entra na escala antes de escalar."
                                action={
                                    isAdmin ? (
                                        <Link to="/colaboradores" className={buttonVariants({ size: "lg" })}>
                                            Cadastrar colaborador
                                        </Link>
                                    ) : null
                                }
                            />
                        ) : listed.length === 0 && listedOff.length === 0 ? (
                            <ListEmpty
                                icon={<CalendarDaysIcon />}
                                title="Ninguém escalado"
                                description={
                                    isAdmin ? "Clique em um dia do calendário para escalar." : "Nada neste mês."
                                }
                            />
                        ) : (
                            <ShiftList
                                key={showAll ? "all" : month}
                                shifts={listed}
                                timeOff={listedOff}
                                newestFirst={showAll}
                                collaborators={collaborators}
                                year={showAll}
                                actions={isAdmin ? actions : undefined}
                            />
                        )}
                    </CardContent>
                </Card>
            </div>
            {day ? (
                <DayDialog
                    date={day}
                    shifts={dayShifts}
                    timeOff={dayOff}
                    collaborators={collaborators}
                    actions={{
                        edit: leaveDay(actions.edit),
                        remove: leaveDay(actions.remove),
                        credit: leaveDay(actions.credit),
                        editOff: leaveDay(actions.editOff),
                        removeOff: leaveDay(actions.removeOff),
                    }}
                    onAdd={() => leaveDay(setEditing)({ shift: null, date: day })}
                    onEditHours={() => leaveDay(setHoursDate)(day)}
                    onClose={() => setDay(null)}
                />
            ) : null}
            {sharing ? <PublicLinkDialog canRotate={isAdmin} onClose={() => setSharing(false)} /> : null}
            {hoursDate && settings ? (
                <DayHoursDialog
                    date={hoursDate}
                    holidays={holidays}
                    shifts={shifts}
                    hours={settings.hours}
                    dayHours={settings.dayHours}
                    onClose={() => setHoursDate(null)}
                />
            ) : null}
            {editing ? (
                <ShiftDialog
                    collaborators={collaborators}
                    shifts={shifts}
                    types={settings?.types ?? []}
                    shift={editing.shift}
                    date={editing.date}
                    onClose={() => setEditing(null)}
                    onHolidaySaved={offerCredit}
                />
            ) : null}
            {credit && creditNeeded ? (
                <CreditDialog
                    {...credit}
                    name={nameOf(credit.collaboratorId)}
                    types={settings?.types ?? []}
                    onClose={() => setCredit(null)}
                />
            ) : null}
            {editingOff && offEntry ? (
                <EntryDialog
                    collaboratorId={editingOff.collaboratorId}
                    types={settings?.types ?? []}
                    entry={offEntry}
                    onClose={() => setEditingOff(null)}
                />
            ) : null}
            <ConfirmDeleteDialog
                open={!!deletingOff}
                onOpenChange={(open) => !open && setDeletingOff(null)}
                title="Apagar folga?"
                description={`${deletingOff ? `${nameOf(deletingOff.collaboratorId)} em ${formatDate(deletingOff.date)}. ` : ""}O lançamento sai do extrato e o saldo é recalculado.`}
                onConfirm={() => save("delete", `/entries/${deletingOff?.id}`, undefined, "Folga apagada")}
            />
            <ConfirmDeleteDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Apagar escala?"
                description={`${deleting ? `${nameOf(deleting.collaboratorId)} em ${formatDate(deleting.date)}. ` : ""}${deleting?.type === "on_call" ? "O banco de horas não muda." : "As horas ganhas nesse dia (feriado ou por horário) saem do extrato e o saldo é recalculado."}`}
                onConfirm={() => save("delete", `/shifts/${deleting?.id}`, undefined, "Escala apagada")}
            />
        </>
    )
}
