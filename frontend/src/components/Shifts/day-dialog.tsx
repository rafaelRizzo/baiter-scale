// Tudo que já está marcado num dia, para editar ou apagar, e os atalhos para acrescentar.
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { formatDate, weekday } from "@/lib/format"
import { ShiftList } from "./shift-list"

type DayDialogProps = React.ComponentProps<typeof ShiftList> & {
    date: string
    onAdd: () => void
    onEditHours: () => void
    onClose: () => void
}

export function DayDialog({ date, onAdd, onEditHours, onClose, ...list }: DayDialogProps) {
    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="first-letter:uppercase">
                        {weekday(date)}, {formatDate(date)}
                    </DialogTitle>
                </DialogHeader>
                <div className="max-h-[60dvh] overflow-y-auto">
                    <ShiftList {...list} />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onEditHours}>
                        Trocar horário
                    </Button>
                    <Button onClick={onAdd}>Escalar alguém</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
