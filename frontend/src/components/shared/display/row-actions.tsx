// Menu "..." das linhas de lista: editar e apagar.
import { EllipsisVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function RowActions({ label, onEdit, onDelete }: { label: string; onEdit: () => void; onDelete?: () => void }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon" className="shrink-0" aria-label={`Ações: ${label}`} />}
            >
                <EllipsisVerticalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36">
                <DropdownMenuItem onClick={onEdit}>
                    <PencilIcon />
                    Editar
                </DropdownMenuItem>
                {onDelete ? (
                    <DropdownMenuItem variant="destructive" onClick={onDelete}>
                        <Trash2Icon />
                        Apagar
                    </DropdownMenuItem>
                ) : null}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
