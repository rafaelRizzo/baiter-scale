// Seletores de data e de data e hora (Popover + Calendar do shadcn) que trocam o input nativo.
// Os valores seguem o formato dos inputs nativos ("aaaa-mm-dd" e "aaaa-mm-ddThh:mm") para não mudar quem já os consome.
import { format, isValid, parse } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarIcon, XIcon } from "lucide-react"
import { type ComponentProps, useState } from "react"
import type { DateRange } from "react-day-picker"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

const DATE = "yyyy-MM-dd"
const DATE_TIME = "yyyy-MM-dd'T'HH:mm"

const parseValue = (value: string | undefined, pattern: string) => {
    if (!value) return undefined
    const date = parse(value, pattern, new Date())
    return isValid(date) ? date : undefined
}

// Base comum dos dois seletores: pt-BR, mês e ano no título com setas (padrão do shadcn, sem listas por cima do calendário), dia da semana em uma letra (o nome abreviado não cabe na célula) e anos de 2020 até 5 à frente.
const calendarProps = {
    locale: ptBR,
    startMonth: new Date(2020, 0),
    endMonth: new Date(new Date().getFullYear() + 5, 11),
    formatters: { formatWeekdayName: (date) => format(date, "EEEEE", { locale: ptBR }).toUpperCase() },
} satisfies Partial<ComponentProps<typeof Calendar>>

type TriggerProps = {
    id?: string
    label: string
    empty: boolean
    open: boolean
    invalid?: boolean
    disabled?: boolean
    onClear?: () => void
}

function PickerTrigger({ id, label, empty, open, invalid, disabled, onClear }: TriggerProps) {
    return (
        <div className="relative">
            <PopoverTrigger
                render={
                    <Button
                        id={id}
                        type="button"
                        variant="outline"
                        aria-expanded={open}
                        aria-invalid={invalid}
                        disabled={disabled}
                        // mesma borda e fundo do Input e do SelectTrigger: o outline usa border-border, mais apagado
                        className={cn(
                            "border-field bg-input/20 dark:bg-input/30 dark:hover:bg-input/50 w-full justify-start font-normal",
                            empty && "text-muted-foreground",
                        )}
                    />
                }
            >
                <CalendarIcon className="text-muted-foreground" />
                <span className="truncate">{label}</span>
            </PopoverTrigger>
            {onClear && !empty && !disabled ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Limpar data"
                    className="text-muted-foreground absolute top-1 right-1"
                    onClick={onClear}
                >
                    <XIcon />
                </Button>
            ) : null}
        </div>
    )
}

type DatePickerProps = {
    id?: string
    value: string
    onChange: (value: string) => void
    min?: string
    max?: string
    placeholder?: string
    invalid?: boolean
    disabled?: boolean
    clearable?: boolean
}

export function DatePicker({
    id,
    value,
    onChange,
    min,
    max,
    placeholder = "Selecione a data",
    invalid,
    disabled,
    clearable = true,
}: DatePickerProps) {
    const [open, setOpen] = useState(false)
    const selected = parseValue(value, DATE)
    const minDate = parseValue(min, DATE)
    const maxDate = parseValue(max, DATE)
    const disabledDays = [minDate && { before: minDate }, maxDate && { after: maxDate }].filter(
        (matcher) => matcher !== undefined,
    )

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PickerTrigger
                id={id}
                label={selected ? format(selected, "dd/MM/yyyy") : placeholder}
                empty={!selected}
                open={open}
                invalid={invalid}
                disabled={disabled}
                onClear={clearable ? () => onChange("") : undefined}
            />
            <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                    mode="single"
                    {...calendarProps}
                    selected={selected}
                    defaultMonth={selected ?? maxDate}
                    disabled={disabledDays}
                    onSelect={(date) => {
                        onChange(date ? format(date, DATE) : "")
                        setOpen(false)
                    }}
                />
            </PopoverContent>
        </Popover>
    )
}

type DateRangePickerProps = {
    id?: string
    from: string
    to: string
    onChange: (from: string, to: string) => void
    placeholder?: string
    invalid?: boolean
    disabled?: boolean
}

// Período em um só calendário: o intervalo só é aplicado quando os dois extremos são escolhidos, então não dispara busca pela metade.
export function DateRangePicker({
    id,
    from,
    to,
    onChange,
    placeholder = "Selecione o período",
    invalid,
    disabled,
}: DateRangePickerProps) {
    const [open, setOpen] = useState(false)
    const [draft, setDraft] = useState<DateRange | undefined>()
    const start = parseValue(from, DATE)
    const end = parseValue(to, DATE)
    const isMobile = useIsMobile()
    const committed = start ? { from: start, to: end } : undefined

    const pick = (range: DateRange | undefined, day: Date) => {
        // com período completo, o próximo clique começa outro em vez de ajustar o anterior
        const next = draft?.from && draft.to ? { from: day, to: undefined } : range
        setDraft(next)
        if (next?.from && next.to) {
            onChange(format(next.from, DATE), format(next.to, DATE))
            setOpen(false)
        }
    }

    const label = start ? `${format(start, "dd/MM/yyyy")} - ${end ? format(end, "dd/MM/yyyy") : "..."}` : placeholder

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next)
                if (next) setDraft(committed)
            }}
        >
            <PickerTrigger
                id={id}
                label={label}
                empty={!start}
                open={open}
                invalid={invalid}
                disabled={disabled}
                onClear={() => onChange("", "")}
            />
            <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                    mode="range"
                    {...calendarProps}
                    numberOfMonths={isMobile ? 1 : 2}
                    selected={draft}
                    defaultMonth={draft?.from}
                    onSelect={pick}
                />
            </PopoverContent>
        </Popover>
    )
}

type DateTimePickerProps = {
    id?: string
    value: string
    onChange: (value: string) => void
    onBlur?: () => void
    placeholder?: string
    invalid?: boolean
    disabled?: boolean
}

export function DateTimePicker({
    id,
    value,
    onChange,
    onBlur,
    placeholder = "Selecione data e hora",
    invalid,
    disabled,
}: DateTimePickerProps) {
    const [open, setOpen] = useState(false)
    const selected = parseValue(value, DATE_TIME)
    const time = selected ? format(selected, "HH:mm") : "00:00"

    const pickDate = (date: Date | undefined) => {
        if (!date) return
        onChange(`${format(date, DATE)}T${time}`)
    }

    const pickTime = (next: string) => {
        if (!/^\d{2}:\d{2}$/.test(next)) return
        onChange(`${format(selected ?? new Date(), DATE)}T${next}`)
    }

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next)
                if (!next) onBlur?.()
            }}
        >
            <PickerTrigger
                id={id}
                label={selected ? format(selected, "dd/MM/yyyy HH:mm") : placeholder}
                empty={!selected}
                open={open}
                invalid={invalid}
                disabled={disabled}
            />
            <PopoverContent align="start" className="w-auto gap-0 p-0">
                <Calendar
                    mode="single"
                    {...calendarProps}
                    selected={selected}
                    defaultMonth={selected}
                    onSelect={pickDate}
                />
                <div className="flex items-center gap-2 border-t p-3">
                    <span className="text-muted-foreground">Hora</span>
                    <Input
                        type="time"
                        aria-label="Hora"
                        value={time}
                        onChange={(event) => pickTime(event.target.value)}
                        className="bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                    />
                </div>
            </PopoverContent>
        </Popover>
    )
}
