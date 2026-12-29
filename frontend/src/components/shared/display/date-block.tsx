// Data em bloco (dia grande, mês e dia da semana), usada nas listas.
import { monthShort, weekdayShort } from "@/lib/format"

export function DateBlock({ date, year = false }: { date: string; year?: boolean }) {
    return (
        <span className="flex w-14 shrink-0 flex-col items-center leading-tight">
            <span className="text-xl font-semibold tabular-nums">{date.slice(8)}</span>
            <span className="text-muted-foreground text-xs">
                {monthShort(date)}
                {year ? ` ${date.slice(2, 4)}` : ""}
            </span>
            <span className="text-muted-foreground text-xs">{weekdayShort(date)}</span>
        </span>
    )
}
