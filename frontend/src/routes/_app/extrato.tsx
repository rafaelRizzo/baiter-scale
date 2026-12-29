// Extrato de um colaborador, com saldo acumulado linha a linha.
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { ListIcon, PlusIcon, UsersIcon } from "lucide-react"
import { useState } from "react"
import { z } from "zod"
import { EntryDialog } from "@/components/Statement/entry-dialog"
import { EntryList } from "@/components/Statement/entry-list"
import { ConfirmDeleteDialog } from "@/components/shared/dialogs/confirm-delete-dialog"
import { PersonAvatar } from "@/components/shared/display/person"
import { ListEmpty } from "@/components/shared/feedback/list-empty"
import { AnimatedTabs } from "@/components/shared/layout/animated-tabs"
import { PageHeader } from "@/components/shared/layout/page-header"
import { DateRangePicker } from "@/components/shared/pickers/date-picker"
import { FilterSelect } from "@/components/shared/pickers/filter-select"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/use-auth"
import { type Entry, useCollaborators, useEntries, useSettings } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { formatDate, formatDays, formatDelta, formatHours } from "@/lib/format"

export const Route = createFileRoute("/_app/extrato")({
    // filtros no endereço: recarregar, voltar e compartilhar mantêm a mesma visão
    validateSearch: z.object({
        c: z.string().max(36).optional().catch(undefined),
        tipo: z.string().max(36).optional().catch(undefined),
        de: z.iso.date().optional().catch(undefined),
        ate: z.iso.date().optional().catch(undefined),
        // vindo do aviso do Painel: já abre o lançamento sem tipo
        pendente: z.boolean().optional().catch(undefined),
    }),
    component: StatementPage,
})

function StatementPage() {
    const { user, isAdmin } = useAuth()
    const { c, tipo: typeFilter = "all", de: from = "", ate: to = "", pendente } = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const save = useSave()
    const { data: collaborators = [], isSuccess: peopleLoaded } = useCollaborators()
    const { data: settings } = useSettings()
    // colaborador só vê o próprio
    const selected = isAdmin ? (c ?? collaborators[0]?.id) : (user?.collaboratorId ?? undefined)
    const { data: entries = [], isLoading, isPlaceholderData } = useEntries(selected)
    const filter = (next: { tipo?: string; de?: string; ate?: string }) =>
        navigate({ search: (previous) => ({ ...previous, ...next }), replace: true })
    const [editing, setEditing] = useState<Entry | "new" | null>(null)
    const [deleting, setDeleting] = useState<Entry | null>(null)

    const types = settings?.types ?? []
    const pending = pendente && isAdmin && !isPlaceholderData && types.length ? entries.find((e) => e.pending) : null
    const dialog = editing ?? pending
    const closeDialog = () => {
        setEditing(null)
        if (pendente) navigate({ search: (previous) => ({ ...previous, pendente: undefined }), replace: true })
    }
    // o mais recente primeiro; o saldo de cada linha continua calculado na ordem das datas
    const rows = entries
        .filter(
            (e) =>
                (!from || e.date >= from) && (!to || e.date <= to) && (typeFilter === "all" || e.typeId === typeFilter),
        )
        .reverse()
    const person = collaborators.find((p) => p.id === selected)
    const sum = (sign: 1 | -1) =>
        rows.reduce((total, e) => (Math.sign(e.deltaMinutes) === sign ? total + e.deltaMinutes : total), 0)

    // "no período" sem período escolhido confundia: o texto diz sempre o que está somado
    const range = [
        from && to
            ? `de ${formatDate(from)} a ${formatDate(to)}`
            : from
              ? `desde ${formatDate(from)}`
              : to
                ? `até ${formatDate(to)}`
                : "em todo o histórico",
        typeFilter === "all" ? "" : ", só o tipo filtrado",
    ].join("")

    if (user && !isAdmin && !user.collaboratorId) {
        return (
            <ListEmpty
                icon={<ListIcon />}
                title="Sem extrato"
                description="Seu acesso não está ligado a um colaborador."
            />
        )
    }

    if (isAdmin && peopleLoaded && !collaborators.length) {
        return (
            <div className="mx-auto max-w-4xl">
                <PageHeader title="Extrato" description="Tudo que entrou e saiu do banco de folgas" />
                <ListEmpty
                    icon={<UsersIcon />}
                    title="Nenhum colaborador ainda"
                    description="O extrato é de cada colaborador. Cadastre o primeiro para lançar folgas."
                    action={
                        <Link to="/colaboradores" className={buttonVariants({ size: "lg" })}>
                            Cadastrar colaborador
                        </Link>
                    }
                />
            </div>
        )
    }

    const stats = person
        ? [
              {
                  label: "Saldo hoje",
                  value: formatHours(person.currentMinutes),
                  hint: formatDays(person.currentMinutes),
              },
              {
                  label: "Depois do já marcado",
                  value: formatHours(person.projectedMinutes),
                  hint: formatDays(person.projectedMinutes),
              },
              { label: "Horas ganhas", value: formatDelta(sum(1)), hint: range, tone: "text-emerald-400" },
              { label: "Horas usadas", value: formatDelta(sum(-1)), hint: range, tone: "text-red-400" },
          ]
        : []

    return (
        <div className="mx-auto max-w-4xl">
            <PageHeader
                title="Extrato"
                description="Tudo que entrou e saiu do banco de folgas"
                actions={
                    isAdmin && selected ? (
                        <Button size="lg" onClick={() => setEditing("new")}>
                            <PlusIcon />
                            Novo lançamento
                        </Button>
                    ) : null
                }
            />
            {isAdmin && selected ? (
                <AnimatedTabs
                    line
                    className="pb-4"
                    value={selected}
                    onValueChange={(id) => navigate({ search: (previous) => ({ ...previous, c: id }) })}
                    items={collaborators.map((p) => ({
                        value: p.id,
                        label: (
                            <span className="flex items-center gap-2 text-sm">
                                <PersonAvatar person={p} className="size-6 text-[0.65rem]" />
                                {p.name}
                            </span>
                        ),
                    }))}
                />
            ) : null}
            <div>
                <dl className="grid grid-cols-2 gap-3 pb-4 lg:grid-cols-4">
                    {stats.map((stat) => (
                        <div key={stat.label} className="bg-card rounded-xl border p-4">
                            <dt className="text-muted-foreground text-xs">{stat.label}</dt>
                            <dd className={`text-2xl font-semibold tabular-nums ${stat.tone ?? ""}`}>{stat.value}</dd>
                            <dd className="text-muted-foreground text-xs">{stat.hint}</dd>
                        </div>
                    ))}
                </dl>
                <div className="flex flex-wrap gap-2 pb-3">
                    <FilterSelect
                        label="Tipo"
                        className="w-full sm:w-56"
                        value={typeFilter}
                        onValueChange={(value) => filter({ tipo: value === "all" ? undefined : value })}
                        items={{
                            all: "Todos os tipos",
                            ...Object.fromEntries(types.map((t) => [t.id, t.description])),
                        }}
                    />
                    <div className="w-full sm:w-64">
                        <DateRangePicker
                            from={from}
                            to={to}
                            onChange={(de, ate) => filter({ de: de || undefined, ate: ate || undefined })}
                        />
                    </div>
                </div>
                {isLoading ? <Skeleton className="h-60 w-full" /> : null}
                {!isLoading && rows.length === 0 ? (
                    <ListEmpty
                        icon={<ListIcon />}
                        title="Nenhum lançamento"
                        description="Ajuste os filtros ou crie um lançamento."
                    />
                ) : null}
                {rows.length ? (
                    <Card className="py-0">
                        <EntryList
                            // trocar de pessoa ou de filtro volta para a primeira página
                            key={`${selected}-${typeFilter}-${from}-${to}`}
                            entries={rows}
                            types={types}
                            // enquanto a lista ainda é da pessoa anterior, o menu não age sobre ela
                            actions={
                                isAdmin && !isPlaceholderData ? { edit: setEditing, remove: setDeleting } : undefined
                            }
                        />
                    </Card>
                ) : null}
            </div>
            {dialog && selected ? (
                <EntryDialog
                    collaboratorId={selected}
                    types={types}
                    entry={dialog === "new" ? null : dialog}
                    onClose={closeDialog}
                />
            ) : null}
            <ConfirmDeleteDialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
                title="Apagar lançamento?"
                description={`Lançamento de ${deleting ? formatDate(deleting.date) : ""}. O saldo é recalculado.`}
                onConfirm={() => save("delete", `/entries/${deleting?.id}`, undefined, "Lançamento apagado")}
            />
        </div>
    )
}
