// Linhas do extrato: data, tipo com descrição, observação, variação e saldo. Funciona em tela estreita.
import { useState } from "react"
import { DateBlock } from "@/components/shared/display/date-block"
import { Pager } from "@/components/shared/display/pager"
import { RowActions } from "@/components/shared/display/row-actions"
import type { Entry, EntryType } from "@/hooks/use-data"
import { formatDate, formatDelta, formatHours, formatRange } from "@/lib/format"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 10

type EntryListProps = {
    entries: Entry[]
    types: EntryType[]
    actions?: { edit: (entry: Entry) => void; remove: (entry: Entry) => void }
}

export function EntryList({ entries, types, actions }: EntryListProps) {
    // o saldo de cada linha já vem calculado: paginar é só na tela
    const [chosenPage, setPage] = useState(0)
    const pages = Math.ceil(entries.length / PAGE_SIZE)
    // ao apagar o último item da página, volta para a anterior
    const page = Math.max(0, Math.min(chosenPage, pages - 1))

    const list = (
        <ul className="divide-y">
            {entries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((entry) => {
                const type = types.find((t) => t.id === entry.typeId)
                return (
                    <li
                        key={entry.id}
                        className={cn(
                            "flex items-center gap-3 px-3 py-3",
                            entry.pending && "bg-amber-500/12 dark:bg-amber-400/8",
                        )}
                    >
                        <DateBlock date={entry.date} year />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                                {entry.pending ? "Falta definir o tipo" : type?.description}
                            </p>
                            {entry.startsAt && entry.endsAt ? (
                                <p className="text-muted-foreground text-xs tabular-nums">
                                    {formatRange(entry.startsAt, entry.endsAt)}
                                </p>
                            ) : null}
                            {entry.note ? (
                                <p className="text-muted-foreground text-xs whitespace-pre-line">{entry.note}</p>
                            ) : null}
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                            <p
                                className={cn(
                                    "text-base font-semibold",
                                    entry.deltaMinutes < 0 && "text-red-400",
                                    entry.deltaMinutes > 0 && "text-emerald-400",
                                )}
                            >
                                {formatDelta(entry.deltaMinutes)}
                            </p>
                            <p className="text-muted-foreground text-xs">saldo {formatHours(entry.balanceMinutes)}</p>
                        </div>
                        {actions ? (
                            <RowActions
                                label={`lançamento de ${formatDate(entry.date)}`}
                                onEdit={() => actions.edit(entry)}
                                onDelete={() => actions.remove(entry)}
                            />
                        ) : null}
                    </li>
                )
            })}
        </ul>
    )

    return (
        <>
            {list}
            {pages > 1 ? <Pager page={page} pages={pages} onChange={setPage} className="p-3" /> : null}
        </>
    )
}
