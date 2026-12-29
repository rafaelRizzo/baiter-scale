// Marcar um dia: trabalhar (escala, pode ganhar horas) ou folgar (usa horas do banco). Editar mexe só na escala.
import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { FormDateField } from "@/components/form/form-date-field"
import { FormSelectField } from "@/components/form/form-select-field"
import { FormTextField } from "@/components/form/form-text-field"
import { FormTextareaField } from "@/components/form/form-textarea-field"
import { FormDialog } from "@/components/shared/dialogs/form-dialog"
import { AnimatedTabs } from "@/components/shared/layout/animated-tabs"
import { type Collaborator, type EntryType, type Shift, shiftLabels, useEntries, useHolidays } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { weekdayIndex } from "@/lib/calendar"
import { formatDelta, formatHours, formatRange, minutesBetween } from "@/lib/format"
import { dayConflict } from "./day-conflict"
import { OnCallPeople } from "./on-call-people"
import { nextType, typeFor } from "./shift-type"
import { onCallRangesFor, type Range, rangeError } from "./split-range"

const NONE = "none"
const typedRangeOk = (from: string, to: string) => (minutesBetween(from, to) ?? 0) > 0
const CUSTOM = "custom"

const buildSchema = (mode: "work" | "off", editing: boolean) =>
    z
        .object({
            date: z.string().min(1, "Informe a data").max(10),
            type: z.enum(["saturday", "holiday", "custom", "on_call"]),
            collaboratorId: z.string().max(36),
            // sobre aviso novo aceita várias pessoas, na ordem dos horários
            people: z.array(z.string().max(36)).max(50),
            hoursTypeId: z.string().max(36),
            startsAt: z.string().max(5),
            endsAt: z.string().max(5),
            note: z.string().trim().max(500, "Máximo de 500 caracteres"),
        })
        .superRefine((values, ctx) => {
            const times = () => {
                if (!values.startsAt) ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Informe o início" })
                if (!values.endsAt || (minutesBetween(values.startsAt, values.endsAt) ?? 1) <= 0) {
                    ctx.addIssue({ code: "custom", path: ["endsAt"], message: "O fim precisa ser depois do início" })
                }
            }
            const onCall = mode === "work" && values.type === "on_call"
            if (onCall && !editing) {
                if (!values.people.length) {
                    ctx.addIssue({ code: "custom", path: ["people"], message: "Escolha quem fica" })
                }
            } else if (!values.collaboratorId) {
                ctx.addIssue({ code: "custom", path: ["collaboratorId"], message: "Escolha o responsável" })
            }
            // sobre aviso guarda o horário na própria escala, também ao editar
            if (onCall) return times()
            if (editing) return
            const typed = mode === "work" && values.type === "custom"
            const select = mode === "off" || values.type === "holiday"
            if (select && !values.hoursTypeId) {
                ctx.addIssue({ code: "custom", path: ["hoursTypeId"], message: "Escolha as horas" })
            }
            if (!typed && !(select && values.hoursTypeId === CUSTOM)) return
            times()
        })

type ShiftDialogProps = {
    collaborators: Collaborator[]
    shifts: Shift[]
    types: EntryType[]
    shift: Shift | null
    // dia clicado no calendário
    date?: string
    onClose: () => void
    // só na edição: oferece o crédito de um feriado que ainda não tem
    onHolidaySaved: (date: string, collaboratorId: string) => void
}

export function ShiftDialog({ collaborators, shifts, types, shift, date, onClose, onHolidaySaved }: ShiftDialogProps) {
    const save = useSave()
    const [mode, setMode] = useState<"work" | "off">("work")
    const [split, setSplit] = useState(true)
    // sem dividir: horário próprio de quem for diferente do geral
    const [own, setOwn] = useState<Record<string, Partial<Range>>>({})
    const form = useForm<z.infer<ReturnType<typeof buildSchema>>>({
        resolver: zodResolver(buildSchema(mode, !!shift)),
        defaultValues: {
            date: shift?.date ?? date ?? "",
            type: shift?.type ?? (date ? typeFor(date, false) : "saturday"),
            collaboratorId: shift?.collaboratorId ?? "",
            people: [],
            hoursTypeId: "",
            startsAt: shift?.type === "on_call" ? (shift.ranges[0]?.startsAt ?? "") : "",
            endsAt: shift?.type === "on_call" ? (shift.ranges[0]?.endsAt ?? "") : "",
            note: shift?.note ?? "",
        },
    })
    const { data: holidays = [] } = useHolidays()
    const [day, type, collaboratorId, hoursTypeId, startsAt, endsAt, picked] = useWatch({
        control: form.control,
        name: ["date", "type", "collaboratorId", "hoursTypeId", "startsAt", "endsAt", "people"],
    })
    const holidayName = holidays.find((h) => h.date === day)?.name
    // escala nova: o tipo acompanha a data até a pessoa escolher outro
    // não depende do tipo escolhido: rodar a cada escolha desfaria a escolha
    const autoType = useRef<string>(form.getValues("type"))
    useEffect(() => {
        if (shift || !day) return
        const next = nextType(form.getValues("type"), autoType.current, day, !!holidayName)
        if (!next) return
        autoType.current = next
        form.setValue("type", next)
    }, [shift, day, holidayName, form])

    const people = collaborators.filter((c) => c.status === "active" || c.id === shift?.collaboratorId)
    const person = people.find((c) => c.id === collaboratorId)
    // folga usa I ou M; crédito de feriado usa FI ou FM
    const saturday = !!day && weekdayIndex(day) === 6
    // escala antiga gravada como sábado em outro dia continua mostrando o tipo dela
    const typeOptions = Object.keys(shiftLabels).filter(
        (t) => t !== "saturday" || !day || saturday || shift?.type === "saturday",
    )
    const symbols = mode === "work" ? ["FI", "FM"] : saturday ? ["M"] : ["I", "M"]
    const offered = types.filter((t) => symbols.includes(t.symbol))
    const chosen = offered.find((t) => t.id === hoursTypeId)
    // tipo de valor livre do cadastro (caso especial)
    const manual = types.find((t) => t.symbol === "S" && t.minutes === null) ?? types.find((t) => t.minutes === null)
    const hourLabels = {
        ...Object.fromEntries(
            offered.map((t) => {
                const name = mode === "off" && saturday ? "Folga de sábado" : t.description
                return [t.id, `${name} (${formatDelta(t.minutes ?? 0)})`]
            }),
        ),
        ...(manual ? { [CUSTOM]: "Horário específico" } : {}),
        ...(mode === "work" ? { [NONE]: "Não lançar agora" } : {}),
    }
    const askHours = !shift && (mode === "off" || type === "holiday")
    const typedWork = !shift && mode === "work" && type === "custom"
    const typed = typedWork || (askHours && hoursTypeId === CUSTOM)
    const typedMinutes = Math.max(minutesBetween(startsAt, endsAt) ?? 0, 0)
    // quanto o banco muda; nulo enquanto nada foi escolhido
    const delta = typed
        ? typedMinutes
            ? (mode === "off" ? -1 : 1) * typedMinutes
            : null
        : askHours
          ? (chosen?.minutes ?? null)
          : null

    // trocar a data pode tirar da lista a opção escolhida
    const stale = !!hoursTypeId && ![NONE, CUSTOM].includes(hoursTypeId) && types.length > 0 && !chosen
    useEffect(() => {
        if (stale) form.resetField("hoursTypeId")
    }, [stale, form])

    // sobre aviso novo: várias pessoas no mesmo cadastro
    const many = !shift && mode === "work" && type === "on_call"
    const individual = many && !split && picked.length > 1
    // os campos por pessoa aparecem mesmo antes do horário geral; a divisão precisa dele
    const onCallRanges =
        many && (individual || typedRangeOk(startsAt, endsAt))
            ? onCallRangesFor(picked, startsAt, endsAt, split, own)
            : []
    const badOwn = individual && onCallRanges.some((r) => !!rangeError(r, startsAt, endsAt))
    // editando: mesmo limite do backend, o intervalo que o sobre aviso do dia já cobre
    const onCallDay =
        shift && type === "on_call"
            ? shifts.filter((s) => s.date === day && s.type === "on_call").flatMap((s) => s.ranges)
            : []
    const others = shifts.some((s) => s.date === day && s.type === "on_call" && s.id !== shift?.id)
    const editError =
        others && onCallDay.length
            ? rangeError(
                  { startsAt, endsAt },
                  onCallDay.map((r) => r.startsAt).sort()[0] ?? "",
                  onCallDay
                      .map((r) => r.endsAt)
                      .sort()
                      .at(-1) ?? "",
              )
            : undefined
    const already = many
        ? people.filter((c) => picked.includes(c.id) && shifts.some((s) => s.date === day && s.collaboratorId === c.id))
        : []
    const entries = useEntries(collaboratorId || undefined)
    // trocando de pessoa a lista anterior ainda aparece: esperar a certa antes de salvar
    const loading = !!collaboratorId && (entries.isPending || entries.isPlaceholderData)
    const sameDay = (entries.data ?? []).filter((e) => e.date === day)
    const pending = sameDay.find((e) => e.pending)
    const scheduled = shifts.some((s) => s.date === day && s.collaboratorId === collaboratorId)
    // já escalada: não há outra escala para criar, só horas para somar
    const nothingNew = !shift && mode === "work" && scheduled && delta === null
    const warning =
        !shift && !many && collaboratorId && !loading
            ? dayConflict({
                  mode,
                  credits: mode === "work" && delta !== null,
                  partial: typed,
                  entries: sameDay.map((e) => ({
                      deltaMinutes: e.deltaMinutes,
                      symbol: types.find((t) => t.id === e.typeId)?.symbol,
                  })),
                  scheduled,
                  saturday,
              })
            : null

    const timeFields =
        typed || (mode === "work" && type === "on_call") ? (
            <div className="grid grid-cols-2 items-start gap-3">
                <FormTextField control={form.control} name="startsAt" label="Das" type="time" />
                <FormTextField control={form.control} name="endsAt" label="Até" type="time" />
            </div>
        ) : null

    return (
        <FormDialog
            title={shift ? "Editar escala" : mode === "off" ? "Nova folga" : "Nova escala"}
            onClose={onClose}
            submitting={form.formState.isSubmitting}
            blocked={many ? already.length > 0 || badOwn : loading || nothingNew || !!editError}
            submitLabel={warning ? "Salvar mesmo assim" : undefined}
            onSubmit={form.handleSubmit(
                async ({ hoursTypeId: hours, startsAt: from, endsAt: to, people: ids, type: kind, ...values }) => {
                    const note = values.note
                    const onCall = kind === "on_call" ? { startsAt: from, endsAt: to } : {}
                    const body = { ...values, ...onCall, type: kind }
                    if (shift) {
                        if (!(await save("put", `/shifts/${shift.id}`, body, "Escala atualizada"))) {
                            return
                        }
                        onClose()
                        if (kind === "holiday") onHolidaySaved(values.date, values.collaboratorId)
                        return
                    }
                    // lançamento pendente do dia é resolvido em vez de ganhar um segundo ao lado
                    const launch = (choice: string, success: string) => {
                        const free = choice === CUSTOM
                        const amount = (mode === "off" ? -1 : 1) * (minutesBetween(from, to) ?? 0)
                        const body = {
                            collaboratorId: values.collaboratorId,
                            date: values.date,
                            typeId: free ? (manual?.id ?? null) : choice,
                            minutes: free ? amount : undefined,
                            startsAt: free ? from : undefined,
                            endsAt: free ? to : undefined,
                        }
                        if (!pending) return save("post", "/entries", { ...body, note }, success)
                        // a anotação antiga do pendente não se perde
                        const notes = [pending.note, note].filter(Boolean).join("\n").slice(0, 500)
                        return save("put", `/entries/${pending.id}`, { ...body, note: notes }, success)
                    }
                    if (mode === "off") {
                        if (await launch(hours, "Folga lançada")) onClose()
                        return
                    }
                    if (kind === "on_call") {
                        const ranges = onCallRangesFor(ids, from, to, split, own)
                        for (const [i, id] of ids.entries()) {
                            const one = { ...values, ...ranges[i], type: kind, collaboratorId: id }
                            if (!(await save("post", "/shifts", one, "Sobre aviso lançado"))) return
                        }
                        onClose()
                        return
                    }
                    if (!scheduled && !(await save("post", "/shifts", body, "Escala criada"))) return
                    // se o crédito falhar, a lista mostra "Lançar crédito de feriado"
                    const choice = kind === "custom" ? CUSTOM : kind === "holiday" ? hours : NONE
                    if (choice !== NONE) await launch(choice, "Horas lançadas")
                    onClose()
                },
            )}
        >
            {shift ? null : (
                <AnimatedTabs
                    fullWidth
                    value={mode}
                    onValueChange={(next) => {
                        setMode(next === "off" ? "off" : "work")
                        form.resetField("hoursTypeId")
                        form.resetField("startsAt")
                        form.resetField("endsAt")
                    }}
                    items={[
                        { value: "work", label: "Trabalhar (ganha horas)" },
                        { value: "off", label: "Folgar (usa horas)" },
                    ]}
                />
            )}
            <FormDateField control={form.control} name="date" label="Data" />
            {mode === "work" ? (
                <FormSelectField
                    control={form.control}
                    name="type"
                    label="Tipo"
                    options={typeOptions}
                    labels={shiftLabels}
                />
            ) : null}
            {/* no sobre aviso novo o horário geral vem antes: a lista de pessoas parte dele */}
            {many ? timeFields : null}
            {many ? (
                <OnCallPeople
                    people={people}
                    picked={picked}
                    onChange={(next) => form.setValue("people", next, { shouldValidate: form.formState.isSubmitted })}
                    split={split}
                    onSplitChange={setSplit}
                    ranges={onCallRanges}
                    bounds={{ startsAt, endsAt }}
                    onRangeChange={(id, patch) => setOwn((all) => ({ ...all, [id]: { ...all[id], ...patch } }))}
                    error={form.formState.errors.people?.message}
                />
            ) : (
                <FormSelectField
                    control={form.control}
                    name="collaboratorId"
                    label="Responsável"
                    options={people.map((c) => c.id)}
                    labels={Object.fromEntries(people.map((c) => [c.id, c.name]))}
                    placeholder="Escolha"
                />
            )}
            {askHours ? (
                <FormSelectField
                    control={form.control}
                    name="hoursTypeId"
                    label={mode === "off" ? "Quanto tempo de folga" : "Horas que entram no banco"}
                    options={Object.keys(hourLabels)}
                    labels={hourLabels}
                    placeholder="Escolha"
                />
            ) : null}
            {!shift && mode === "work" && type === "saturday" ? (
                <p className="text-muted-foreground text-xs">
                    Sábado não gera horas no banco. Para lançar, use o tipo Personalizado.
                </p>
            ) : null}
            {mode === "work" && type === "on_call" ? (
                <p className="text-muted-foreground text-xs">Sobre aviso é só registro: não muda o banco de horas.</p>
            ) : null}
            {many ? null : timeFields}
            {editError ? (
                <p role="alert" className="text-destructive text-xs">
                    {editError}
                </p>
            ) : null}
            {typed && typedMinutes ? (
                <p className="text-muted-foreground text-xs">
                    {formatRange(startsAt, endsAt)} são {formatHours(typedMinutes)}.
                </p>
            ) : null}
            {(askHours || typedWork) && person ? (
                // conta os lançamentos futuros para não prometer a mesma hora duas vezes
                <p className="text-muted-foreground text-xs" aria-live="polite">
                    {person.name} tem {formatHours(person.projectedMinutes)} no banco
                    {delta === null ? "" : `, fica com ${formatHours(person.projectedMinutes + delta)}`}.
                </p>
            ) : null}
            {pending && delta !== null ? (
                <p className="text-muted-foreground text-xs">
                    Há um lançamento pendente nesse dia: ele será completado, mantendo a observação que já tinha.
                </p>
            ) : null}
            {already.length ? (
                <p role="alert" className="text-xs text-amber-600 dark:text-amber-400">
                    Já está na escala desse dia: {already.map((c) => c.name).join(", ")}.
                </p>
            ) : null}
            {!many && (warning || (mode === "work" && scheduled && !shift)) ? (
                <p role="alert" className="text-xs text-amber-600 dark:text-amber-400">
                    {warning}
                    {mode === "work" && scheduled ? " Já está na escala desse dia: salvar só soma as horas." : ""}
                </p>
            ) : null}
            <FormTextareaField control={form.control} name="note" label="Observação" />
        </FormDialog>
    )
}
