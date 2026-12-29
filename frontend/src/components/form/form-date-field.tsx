// Campo de data (react-hook-form + DatePicker).
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form"
import { DatePicker } from "@/components/shared/pickers/date-picker"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"

type FormDateFieldProps<T extends FieldValues> = { control: Control<T>; name: FieldPath<T>; label: string }

export function FormDateField<T extends FieldValues>({ control, name, label }: FormDateFieldProps<T>) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
                    <DatePicker
                        id={field.name}
                        value={String(field.value ?? "")}
                        onChange={field.onChange}
                        invalid={fieldState.invalid}
                        clearable={false}
                    />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
            )}
        />
    )
}
