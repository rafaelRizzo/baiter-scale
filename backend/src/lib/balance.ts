// Regras puras do saldo: extrato acumulado, saldo de hoje e saldo previsto.
type Movement = { date: string; seq: number; deltaMinutes: number }

// "hoje" no fuso da equipe, como YYYY-MM-DD
export const today = (now = new Date()) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now)

export const statement = <T extends Movement>(openingMinutes: number, entries: T[]) => {
    let balance = openingMinutes
    return [...entries]
        .sort((a, b) => a.date.localeCompare(b.date) || a.seq - b.seq)
        .map((entry) => {
            balance += entry.deltaMinutes
            return { ...entry, balanceMinutes: balance }
        })
}

export const balances = (openingMinutes: number, entries: Movement[], reference: string) => {
    let current = openingMinutes
    let projected = openingMinutes
    for (const { date, deltaMinutes } of entries) {
        projected += deltaMinutes
        if (date <= reference) current += deltaMinutes
    }
    return { currentMinutes: current, projectedMinutes: projected }
}
