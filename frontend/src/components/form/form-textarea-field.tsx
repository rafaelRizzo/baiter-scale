// Campo de texto longo de formulário (react-hook-form + Field do shadcn).
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

type FormTextareaFieldProps<T extends FieldValues> = { control: Control<T>; name: FieldPath<T>; label: string }

export function FormTextareaField<T extends FieldValues>({ control, name, label }: FormTextareaFieldProps<T>) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
                    <Textarea
                        id={field.name}
                        name={field.name}
                        ref={field.ref}
                        value={String(field.value ?? "")}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        maxLength={500}
                        className="max-h-40 min-h-20 resize-none"
                        aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
            )}
        />
    )
}
