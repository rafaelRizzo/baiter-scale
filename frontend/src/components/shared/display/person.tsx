// Identidade de cada pessoa em todo o app: a cor da planilha, com iniciais ou nome.
import type { Collaborator } from "@/hooks/use-data"
import { personColor } from "@/lib/person-color"
import { cn } from "@/lib/utils"

// a página pública não manda foto, por isso ela é opcional
type Person = (Pick<Collaborator, "name" | "color"> & { avatarUrl?: string | null }) | undefined

export function PersonAvatar({ person, className }: { person: Person; className?: string }) {
    return (
        <span
            aria-hidden
            className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold",
                person ? personColor(person.color) : "bg-muted",
                className,
            )}
        >
            {person?.avatarUrl ? (
                <img src={person.avatarUrl} alt="" className="size-full object-cover" />
            ) : (
                person?.name.slice(0, 2)
            )}
        </span>
    )
}
