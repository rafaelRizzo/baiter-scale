// Lista de escalas e folgas do banco, com data, pessoa e observação; as ações só aparecem para quem pode alterar.

import { Fragment, useState } from "react"
import { DateBlock } from "@/components/shared/display/date-block"
import { Pager } from "@/components/shared/display/pager"
import { PersonAvatar } from "@/components/shared/display/person"
import { RowActions } from "@/components/shared/display/row-actions"
import { Button } from "@/components/ui/button"
import { type Collaborator, type Shift, shiftLabels, type TimeOff } from "@/hooks/use-data"
import { formatDate, formatRange } from "@/lib/format"

const PAGE_SIZE = 5

type ShiftListProps = {
    shifts: Shift[]
    timeOff?: TimeOff[]
    newestFirst?: boolean
    collaborators: (Pick<Collaborator, "id" | "name" | "color"> & { avatarUrl?: string | null })[]
    year?: boolean
    actions?: {
        edit: (shift: Shift) => void
        remove: (shift: Shift) => void
        credit: (shift: Shift) => void
        editOff: (off: TimeOff) => void
        removeOff: (off: TimeOff) => void
    }
}

export function ShiftList({ shifts, timeOff = [], newestFirst, collaborators, year, actions }: ShiftListProps) {
    const rows = [
        ...shifts.map((shift) => ({ date: shift.date, shift, off: null })),
        ...timeOff.map((off) => ({ date: off.date, shift: null, off })),
    ].sort((a, b) => a.date.localeCompare(b.date) * (newestFirst ? -1 : 1))

    // paginação só na tela; ao apagar o último item da página, volta para a anterior
    const [chosenPage, setPage] = useState(0)
    const pages = Math.ceil(rows.length / PAGE_SIZE)
    const page = Math.max(0, Math.min(chosenPage, pages - 1))
    const start = page * PAGE_SIZE

    const list = (
        <ul className="divide-y">
            {rows.slice(start, start + PAGE_SIZE).map(({ shift, off }, index) => {
                if (off) {
                    const who = collaborators.find((c) => c.id === off.collaboratorId)
                    return (
                        <li
                            // biome-ignore lint/suspicious/noArrayIndexKey: pode haver duas folgas iguais no dia
                            key={`${off.date}-${off.collaboratorId}-${index}`}
                            className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
                        >
                            <DateBlock date={off.date} year={year} />
                            <PersonAvatar person={who} />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium">
                                    {who?.name}
                                    <span className="text-muted-foreground font-normal">
                                        {" · "}
                                        {off.startsAt && off.endsAt ? (
                                            <>
                                                Folga{" "}
                                                <span className="whitespace-nowrap">
                                                    {formatRange(off.startsAt, off.endsAt)}
                                                </span>
                                            </>
                                        ) : off.half ? (
                                            "Meia folga"
                                        ) : (
                                            "Folga"
                                        )}
                                    </span>
                                </p>
                            </div>
                            {actions ? (
                                <RowActions
                                    label={`folga de ${formatDate(off.date)}`}
                                    onEdit={() => actions.editOff(off)}
                                    onDelete={() => actions.removeOff(off)}
                                />
                            ) : null}
                        </li>
                    )
                }
                const person = collaborators.find((c) => c.id === shift.collaboratorId)
                return (
                    <li key={shift.id} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
                        <DateBlock date={shift.date} year={year} />
                        <PersonAvatar person={person} />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                                {person?.name}
                                <span className="text-muted-foreground font-normal">
                                    {" · "}
                                    {shiftLabels[shift.type]}
                                    {shift.ranges.map((r) => (
                                        <Fragment key={`${r.startsAt}-${r.endsAt}`}>
                                            {" · "}
                                            <span className="whitespace-nowrap">
                                                {formatRange(r.startsAt, r.endsAt)}
                                            </span>
                                        </Fragment>
                                    ))}
                                </span>
                            </p>
                            {shift.note ? (
                                <p className="text-muted-foreground text-xs whitespace-pre-line">{shift.note}</p>
                            ) : null}
                            {actions && shift.creditMissing ? (
                                <Button variant="link" size="xs" className="px-0" onClick={() => actions.credit(shift)}>
                                    Lançar crédito de feriado
                                </Button>
                            ) : null}
                        </div>
                        {actions ? (
                            <RowActions
                                label={`escala de ${formatDate(shift.date)}`}
                                onEdit={() => actions.edit(shift)}
                                onDelete={() => actions.remove(shift)}
                            />
                        ) : null}
                    </li>
                )
            })}
        </ul>
    )

    if (pages <= 1) return list

    return (
        <>
            {list}
            <Pager page={page} pages={pages} onChange={setPage} className="pt-3" />
        </>
    )
}
