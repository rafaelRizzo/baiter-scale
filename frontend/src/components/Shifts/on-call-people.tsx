// Quem fica de sobre aviso: a ordem dos horários começa pela do clique e muda arrastando.
import { GripVerticalIcon } from "lucide-react"
import { Reorder } from "motion/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import type { Collaborator } from "@/hooks/use-data"
import { formatRange } from "@/lib/format"
import { type Range, rangeError } from "./split-range"

type OnCallPeopleProps = {
    people: Collaborator[]
    picked: string[]
    onChange: (picked: string[]) => void
    split: boolean
    onSplitChange: (split: boolean) => void
    // horário de cada um, na ordem escolhida; dividindo, vazio enquanto o intervalo não foi preenchido
    ranges: Range[]
    // horário geral: ninguém pode sair dele
    bounds: Range
    onRangeChange: (id: string, patch: Partial<Range>) => void
    error?: string
}

export function OnCallPeople({
    people,
    picked,
    onChange,
    split,
    onSplitChange,
    ranges,
    onRangeChange,
    bounds,
    error,
}: OnCallPeopleProps) {
    // teclado: setas sobem e descem a pessoa, para quem não arrasta
    const move = (from: number, to: number) => {
        const next = [...picked]
        const [id] = next.splice(from, 1)
        if (!id || to < 0 || to >= picked.length) return
        next.splice(to, 0, id)
        onChange(next)
    }
    return (
        <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Quem fica de sobre aviso</legend>
            <div className="flex flex-wrap gap-2">
                {people.map((person) => {
                    const order = picked.indexOf(person.id)
                    return (
                        <Button
                            key={person.id}
                            type="button"
                            variant={order < 0 ? "outline" : "default"}
                            aria-pressed={order >= 0}
                            onClick={() =>
                                onChange(order < 0 ? [...picked, person.id] : picked.filter((id) => id !== person.id))
                            }
                        >
                            {order >= 0 && picked.length > 1 && split ? `${order + 1}º ` : ""}
                            {person.name}
                        </Button>
                    )
                })}
            </div>
            {error ? (
                <p role="alert" className="text-destructive text-xs">
                    {error}
                </p>
            ) : null}
            {picked.length > 1 ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                    <span>Dividir o horário entre eles</span>
                    <Switch checked={split} onCheckedChange={onSplitChange} aria-label="Dividir o horário entre eles" />
                </div>
            ) : null}
            {picked.length < 2 || ranges.length < 2 ? null : split ? (
                // o horário é da posição: arrastar troca quem fica em cada um
                <Reorder.Group axis="y" values={picked} onReorder={onChange} className="space-y-1">
                    {picked.map((id, i) => {
                        const range = ranges[i]
                        const name = people.find((p) => p.id === id)?.name
                        const time = range ? formatRange(range.startsAt, range.endsAt) : ""
                        return (
                            <Reorder.Item
                                key={id}
                                value={id}
                                tabIndex={0}
                                aria-label={`${name}: ${time}. Use as setas para mudar a ordem`}
                                onKeyDown={(event: React.KeyboardEvent) => {
                                    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
                                    if (!step) return
                                    event.preventDefault()
                                    move(i, i + step)
                                }}
                                className="bg-muted/50 focus-visible:ring-ring relative flex cursor-grab items-center gap-2 rounded-md border px-2 py-1.5 text-xs select-none focus-visible:ring-2 active:cursor-grabbing"
                            >
                                <GripVerticalIcon aria-hidden className="text-muted-foreground size-3.5" />
                                <span className="min-w-0 truncate font-medium">{name}</span>
                                <span className="text-muted-foreground ml-auto tabular-nums">{time}</span>
                            </Reorder.Item>
                        )
                    })}
                </Reorder.Group>
            ) : (
                <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">Altere só quem tiver horário diferente.</p>
                    <ul className="space-y-1">
                        {picked.map((id, i) => {
                            const range = ranges[i]
                            if (!range) return null
                            const name = people.find((p) => p.id === id)?.name
                            const { startsAt, endsAt } = range
                            const message = rangeError(range, bounds.startsAt, bounds.endsAt)
                            const invalid = !!message
                            return (
                                <li key={id} className="bg-muted/50 rounded-md border px-2 py-1.5 text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                                        <Input
                                            type="time"
                                            className="w-24 tabular-nums"
                                            aria-label={`${name}: das`}
                                            aria-invalid={invalid}
                                            value={startsAt}
                                            onChange={(e) => onRangeChange(id, { startsAt: e.target.value })}
                                        />
                                        <span className="text-muted-foreground">até</span>
                                        <Input
                                            type="time"
                                            className="w-24 tabular-nums"
                                            aria-label={`${name}: até`}
                                            aria-invalid={invalid}
                                            value={endsAt}
                                            onChange={(e) => onRangeChange(id, { endsAt: e.target.value })}
                                        />
                                    </div>
                                    {message ? (
                                        <p role="alert" className="text-destructive mt-1">
                                            {message}
                                        </p>
                                    ) : null}
                                </li>
                            )
                        })}
                    </ul>
                </div>
            )}
        </fieldset>
    )
}
