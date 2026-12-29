// Escolha de cor do formulário: paleta fixa com os tons do Tailwind.
import { CheckIcon } from "lucide-react"
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { PERSON_COLORS } from "@/lib/person-color"
import { cn } from "@/lib/utils"

export function FormColorField<T extends FieldValues>({
    control,
    name,
    label,
}: {
    control: Control<T>
    name: FieldPath<T>
    label: string
}) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => {
                const value = String(field.value).toUpperCase()
                return (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>{label}</FieldLabel>
                        <div className="grid grid-cols-5 justify-items-center gap-2.5 p-0.5 sm:flex">
                            {Object.entries(PERSON_COLORS).map(([color, option]) => (
                                <button
                                    key={color}
                                    type="button"
                                    aria-label={option.name}
                                    title={option.name}
                                    aria-pressed={value === color}
                                    onClick={() => field.onChange(color)}
                                    className={cn(
                                        "ring-offset-popover flex size-8 cursor-pointer items-center justify-center rounded-full ring-offset-2 transition-[box-shadow,scale] duration-150 active:scale-95",
                                        option.dot,
                                        value === color && "ring-foreground ring-2",
                                    )}
                                >
                                    {value === color ? <CheckIcon className="size-4 text-white" /> : null}
                                </button>
                            ))}
                        </div>
                        {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </Field>
                )
            }}
        />
    )
}
