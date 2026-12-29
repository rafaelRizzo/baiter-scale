// Contas do calendário da escala. Mês é "YYYY-MM" e data é "YYYY-MM-DD".
export const addMonths = (month: string, delta: number) =>
    new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + delta, 1)).toISOString().slice(0, 7)

export const monthDays = (month: string) => {
    const count = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()
    return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)
}

export const weekdayIndex = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()

export const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]

type TeamMember = { id: string; status: "active" | "inactive"; offDays: number[] }

// Quem trabalha e quem folga no dia. A escala vale mais que a folga fixa, e a folga fixa não reescreve o passado.
export const dayTeam = <T extends TeamMember>(
    date: string,
    shifts: { date: string; collaboratorId: string }[],
    people: T[],
    now: string,
    timeOff: { date: string; collaboratorId: string; half: boolean }[] = [],
) => {
    const scheduledIds = new Set(shifts.filter((s) => s.date === date).map((s) => s.collaboratorId))
    const scheduled = people.filter((p) => scheduledIds.has(p.id))
    // folga de dia inteiro tira da conta; meia folga ainda trabalha
    const away = new Set(timeOff.filter((t) => t.date === date && !t.half).map((t) => t.collaboratorId))
    const rest =
        date >= now ? people.filter((p) => p.status === "active" && !scheduledIds.has(p.id) && !away.has(p.id)) : []
    const weekday = weekdayIndex(date)
    return {
        scheduled,
        // quem não tem folga fixa trabalha mesmo sem estar na escala; feriado quem trata é o calendário
        regular: rest.filter((p) => !p.offDays.includes(weekday)),
        off: rest.filter((p) => p.offDays.includes(weekday)),
    }
}

// Próximo feriado a partir de hoje: os do calendário (domingo não pede ninguém) e os lançados à mão na escala.
export const nextHoliday = (now: string, holidays: { date: string }[], shifts: { date: string; type: string }[]) =>
    [...holidays.filter((h) => weekdayIndex(h.date) !== 0), ...shifts.filter((s) => s.type === "holiday")]
        .map((item) => item.date)
        .filter((date) => date >= now)
        .sort()[0]

const DAY_KINDS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const

// Feriado do calendário oficial ou marcado à mão numa escala.
export const isHoliday = (date: string, holidays: { date: string }[], shifts: { date: string; type: string }[]) =>
    holidays.some((h) => h.date === date) || shifts.some((s) => s.date === date && s.type === "holiday")

// Expediente do dia: o que foi trocado na data vence a semana. Nulo é sem atendimento.
export const hoursOf = (
    date: string,
    holiday: boolean,
    week: { day: string; startsAt: string; endsAt: string }[],
    overrides: { date: string; startsAt: string | null; endsAt: string | null }[],
) => {
    const override = overrides.find((o) => o.date === date)
    const weekday = weekdayIndex(date)
    // feriado em domingo segue o domingo
    const kind = holiday && weekday !== 0 ? "holiday" : DAY_KINDS[weekday]
    const { startsAt, endsAt } = override ?? week.find((h) => h.day === kind) ?? { startsAt: null, endsAt: null }
    return startsAt && endsAt ? { startsAt, endsAt, changed: !!override } : null
}
