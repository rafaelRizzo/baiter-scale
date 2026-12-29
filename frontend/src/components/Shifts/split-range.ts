// Divide um horário "HH:MM" em partes iguais, na ordem; a sobra da divisão fica na última.
import { z } from "zod"
import { formatRange } from "@/lib/format"

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
const toTime = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

export const splitRange = (startsAt: string, endsAt: string, parts: number) => {
    const start = toMinutes(startsAt)
    const end = toMinutes(endsAt)
    const size = Math.floor((end - start) / parts)
    return Array.from({ length: parts }, (_, i) => ({
        startsAt: toTime(start + size * i),
        endsAt: toTime(i === parts - 1 ? end : start + size * (i + 1)),
    }))
}

export type Range = { startsAt: string; endsAt: string }

// um horário por pessoa, na ordem: dividindo, partes iguais; sem dividir, o geral com os ajustes de cada um
export const onCallRangesFor = (
    ids: string[],
    startsAt: string,
    endsAt: string,
    split: boolean,
    own: Record<string, Partial<Range>>,
): Range[] => {
    if (ids.length < 2) return ids.map(() => ({ startsAt, endsAt }))
    if (split) return splitRange(startsAt, endsAt, ids.length)
    return ids.map((id) => ({ startsAt, endsAt, ...own[id] }))
}

// horário de uma pessoa precisa caber no do sobre aviso ("HH:MM" compara como texto)
const personRange = (from: string, to: string) =>
    z
        .object({
            startsAt: z.string().min(1, "Informe o início").max(5),
            endsAt: z.string().min(1, "Informe o fim").max(5),
        })
        .superRefine(({ startsAt, endsAt }, ctx) => {
            const issue = (message: string) => ctx.addIssue({ code: "custom", message })
            if (endsAt <= startsAt) return issue("O fim precisa ser depois do início")
            if (startsAt < from || endsAt > to) issue(`Precisa ficar dentro de ${formatRange(from, to)}`)
        })

// sem o horário geral completo não há limite: quem cobra é a validação do formulário
export const rangeError = (range: Range, from: string, to: string) =>
    from && to && to > from ? personRange(from, to).safeParse(range).error?.issues[0]?.message : undefined
