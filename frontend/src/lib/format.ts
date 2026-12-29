// Horas, dias e datas na tela. Datas são texto YYYY-MM-DD e nunca passam por fuso.
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 })

export const formatHours = (minutes: number) => `${number.format(minutes / 60)}h`

export const formatDelta = (minutes: number) => (minutes > 0 ? `+${formatHours(minutes)}` : formatHours(minutes))

// um dia de folga são 8 horas: "4 dias, 6h 30min"
export const formatDays = (minutes: number) => {
    const total = Math.abs(Math.round(minutes))
    const days = Math.floor(total / 480)
    const hours = Math.floor((total % 480) / 60)
    const rest = total % 60
    const time = [hours ? `${hours}h` : "", rest ? `${rest}min` : ""].filter(Boolean).join(" ")
    const text = [days ? `${days} ${days === 1 ? "dia" : "dias"}` : "", time].filter(Boolean).join(", ")
    return text ? `${minutes < 0 ? "-" : ""}${text}` : "0h"
}

export const formatDate = (date: string) => date.split("-").reverse().join("/")

const weekdays = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" })
export const weekday = (date: string) => weekdays.format(new Date(`${date}T00:00:00Z`))

const short = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat("pt-BR", { ...options, timeZone: "UTC" })
    return (date: string) => formatter.format(new Date(`${date}T00:00:00Z`)).replace(".", "")
}
export const monthShort = short({ month: "short" })
export const weekdayShort = short({ weekday: "short" })

export const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000

export const today = (now = new Date()) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now)

// "1,5" ou "-2" em horas para minutos; null se não for número
export const hoursToMinutes = (text: string) => {
    const hours = Number(text.trim().replace(",", "."))
    return text.trim() && Number.isFinite(hours) ? Math.round(hours * 60) : null
}

// minutos entre dois "HH:MM" do mesmo dia; null se faltar um deles
export const minutesBetween = (start: string, end: string) => {
    const of = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    return start && end ? of(end) - of(start) : null
}

// "14:00" e "15:30" viram "14h-15h30"
export const formatRange = (start: string, end: string) =>
    [start, end].map((time) => time.replace(":00", "h").replace(":", "h")).join("-")

export const offLabel = (off: { half: boolean; startsAt?: string | null; endsAt?: string | null }) => {
    if (off.startsAt && off.endsAt) return `folga ${formatRange(off.startsAt, off.endsAt)}`
    return off.half ? "½ folga" : "folga"
}
