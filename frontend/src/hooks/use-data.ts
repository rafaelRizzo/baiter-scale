// Leituras da API: tipos espelham os schemas de saída do backend (backend/src/modules).
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import type { Role } from "@/hooks/use-auth"
import { api } from "@/lib/api"

export type Collaborator = {
    id: string
    name: string
    color: string
    openingMinutes: number
    status: "active" | "inactive"
    // folga fixa da semana, 0 = domingo
    offDays: number[]
    currentMinutes: number
    projectedMinutes: number
    pendingCount: number
    avatarUrl: string | null
}
export type Entry = {
    id: string
    collaboratorId: string
    date: string
    typeId: string | null
    deltaMinutes: number
    startsAt: string | null
    endsAt: string | null
    note: string | null
    pending: boolean
    balanceMinutes: number
}
export type ShiftType = "saturday" | "holiday" | "custom" | "on_call"
export type TimeRange = { startsAt: string; endsAt: string }
export type Shift = {
    id: string
    date: string
    type: ShiftType
    collaboratorId: string
    note: string | null
    creditMissing: boolean
    // horas trabalhadas com início e fim nesse dia
    ranges: TimeRange[]
}
export type Holiday = { date: string; name: string }
export type EntryType = { id: string; symbol: string; description: string; minutes: number | null }
export type DayKind = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday" | "holiday"
export type BusinessHours = { day: DayKind; startsAt: string; endsAt: string }
export type DayHours = { date: string; startsAt: string | null; endsAt: string | null }
export type Access = { id: string; name: string; login: string; role: Role; collaboratorId: string | null }

export const shiftLabels: Record<ShiftType, string> = {
    saturday: "Sábado",
    holiday: "Feriado",
    custom: "Personalizado",
    on_call: "Sobre aviso",
}
export const dayLabels: Record<DayKind, string> = {
    monday: "Segunda",
    tuesday: "Terça",
    wednesday: "Quarta",
    thursday: "Quinta",
    friday: "Sexta",
    saturday: "Sábado",
    sunday: "Domingo",
    holiday: "Feriados",
}

const get = async <T>(url: string, params?: object) => (await api.get<T>(url, { params })).data

export const useCollaborators = () =>
    useQuery({
        queryKey: ["collaborators"],
        queryFn: async () => (await get<{ records: Collaborator[] }>("/collaborators")).records,
    })

export const useEntries = (collaboratorId: string | undefined) =>
    useQuery({
        queryKey: ["entries", collaboratorId],
        queryFn: async () => (await get<{ records: Entry[] }>("/entries", { collaboratorId })).records,
        enabled: !!collaboratorId,
        // trocar de pessoa mantém a lista anterior até a nova chegar, sem piscar
        placeholderData: keepPreviousData,
    })

// id é o do lançamento no extrato; a página pública não recebe
export type TimeOff = {
    id?: string
    date: string
    collaboratorId: string
    half: boolean
    startsAt?: string | null
    endsAt?: string | null
}

const shiftsQuery = { queryKey: ["shifts"], queryFn: () => get<{ records: Shift[]; timeOff: TimeOff[] }>("/shifts") }

export const useShifts = () => useQuery({ ...shiftsQuery, select: (data) => data.records })

// folgas tiradas do banco, na mesma resposta da escala
export const useTimeOff = () => useQuery({ ...shiftsQuery, select: (data) => data.timeOff })

export const useHolidays = () =>
    useQuery({
        queryKey: ["holidays"],
        queryFn: async () => (await get<{ records: Holiday[] }>("/holidays")).records,
        // o servidor só atualiza uma vez por dia
        staleTime: 60 * 60_000,
    })

export const useSettings = () =>
    useQuery({
        queryKey: ["settings"],
        queryFn: () => get<{ types: EntryType[]; hours: BusinessHours[]; dayHours: DayHours[] }>("/settings"),
    })

export const useAccesses = (enabled: boolean) =>
    useQuery({
        queryKey: ["users"],
        queryFn: async () => (await get<{ records: Access[] }>("/users")).records,
        enabled,
    })

export const usePublicLink = (enabled: boolean) =>
    useQuery({
        queryKey: ["public-link"],
        queryFn: async () => (await get<{ token: string }>("/shifts/public-link")).token,
        enabled,
    })

type PublicSchedule = {
    hours: BusinessHours[]
    dayHours: DayHours[]
    timeOff: TimeOff[]
    holidays: Holiday[]
    records: Pick<Shift, "id" | "date" | "type" | "collaboratorId" | "ranges">[]
    people: Pick<Collaborator, "id" | "name" | "color" | "status" | "offDays" | "avatarUrl">[]
}

export const usePublicSchedule = (token: string) =>
    useQuery({
        queryKey: ["public-schedule", token],
        queryFn: () => get<PublicSchedule>(`/public/shifts/${encodeURIComponent(token)}`),
        // tela que pode ficar aberta o dia todo
        refetchInterval: 60_000,
        // observação e crédito não saem na página pública
        select: (data) => ({
            people: data.people,
            holidays: data.holidays,
            hours: data.hours,
            dayHours: data.dayHours,
            timeOff: data.timeOff,
            shifts: data.records.map((s): Shift => ({ ...s, note: null, creditMissing: false })),
        }),
    })
