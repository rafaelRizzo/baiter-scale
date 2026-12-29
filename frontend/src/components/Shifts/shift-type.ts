// Tipo da escala nova conforme a data.
import { weekdayIndex } from "@/lib/calendar"

// feriado ou sábado pela data; qualquer outro dia é personalizado
export const typeFor = (date: string, holiday: boolean) => {
    if (holiday) return "holiday"
    return weekdayIndex(date) === 6 ? "saturday" : "custom"
}

// ao mudar a data: acompanha, a menos que a pessoa tenha escolhido outro tipo que ainda vale
export const nextType = (current: string, auto: string, date: string, holiday: boolean) => {
    const invalid = current === "saturday" && weekdayIndex(date) !== 6
    return current === auto || invalid ? typeFor(date, holiday) : null
}
