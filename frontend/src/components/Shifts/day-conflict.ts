// Avisa quando a pessoa já tem algo no mesmo dia. Só avisa: lançar duas vezes às vezes é o certo.
type DayConflictInput = {
    mode: "work" | "off"
    // vai somar horas junto com a escala
    credits: boolean
    entries: { deltaMinutes: number; symbol?: string }[]
    scheduled: boolean
    saturday: boolean
    // valor digitado: folga de algumas horas cabe até em dia de escala
    partial?: boolean
}

export const dayConflict = ({ mode, credits, entries, scheduled, saturday, partial }: DayConflictInput) => {
    // qualquer desconto no dia conta como folga, inclusive a de horário específico
    const off = entries.some((e) => e.deltaMinutes < 0)
    if (mode === "off") {
        if (off) return "Essa pessoa já tem folga lançada nesse dia."
        // folga de algumas horas cabe em dia de trabalho
        if (partial) return null
        if (entries.some((e) => e.deltaMinutes > 0)) return "Essa pessoa já tem horas ganhas nesse dia."
        return scheduled ? "Essa pessoa está escalada nesse dia." : null
    }
    // meia folga no sábado já é o dia todo
    if (entries.some((e) => e.symbol === "I" || (saturday && e.symbol === "M")))
        return "Essa pessoa está de folga nesse dia."
    if (credits && entries.some((e) => e.deltaMinutes > 0)) {
        return "Essa pessoa já tem horas lançadas nesse dia."
    }
    return null
}
