// Foto do colaborador: enviar, trocar e remover. Salva na hora, fora do formulário.
import { useRef } from "react"
import { toast } from "sonner"
import { PersonAvatar } from "@/components/shared/display/person"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { type Collaborator, useCollaborators } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { AVATAR_TYPES, avatarError, resizeAvatar } from "@/lib/avatar"

export function AvatarField({ person }: { person: Collaborator }) {
    const save = useSave()
    const input = useRef<HTMLInputElement>(null)
    // o diálogo guarda a pessoa de quando abriu; a foto vem da lista atualizada
    const { data: people = [] } = useCollaborators()
    const current = people.find((p) => p.id === person.id) ?? person
    const url = `/collaborators/${person.id}/avatar`

    const upload = async (file: File | undefined) => {
        if (!file) return
        const problem = avatarError(file)
        if (problem) return toast.error(problem)
        try {
            await save("put", url, await resizeAvatar(file), "Foto salva")
        } catch {
            toast.error("Não foi possível ler a imagem")
        }
    }

    return (
        <Field>
            <FieldLabel>Foto</FieldLabel>
            <div className="flex items-center gap-3">
                <PersonAvatar person={current} className="size-14 text-sm" />
                <input
                    ref={input}
                    type="file"
                    accept={AVATAR_TYPES.join(",")}
                    aria-label="Arquivo da foto"
                    className="hidden"
                    onChange={(event) => {
                        void upload(event.target.files?.[0])
                        // permite escolher o mesmo arquivo de novo
                        event.target.value = ""
                    }}
                />
                <Button type="button" variant="outline" size="lg" onClick={() => input.current?.click()}>
                    {current.avatarUrl ? "Trocar foto" : "Enviar foto"}
                </Button>
                {current.avatarUrl ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="lg"
                        onClick={() => void save("delete", url, undefined, "Foto removida")}
                    >
                        Remover
                    </Button>
                ) : null}
            </div>
            <FieldDescription>JPG ou PNG, até 10 MB.</FieldDescription>
        </Field>
    )
}
