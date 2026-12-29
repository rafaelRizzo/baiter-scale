// Casca dos formulários em dialog: título, corpo rolável e botões. Montado só enquanto aberto.
import type { FormEventHandler, ReactNode } from "react"
import { DialogScrollArea } from "@/components/shared/dialogs/dialog-scroll-area"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"

type FormDialogProps = {
    title: string
    onClose: () => void
    onSubmit: FormEventHandler<HTMLFormElement>
    submitting: boolean
    blocked?: boolean
    submitLabel?: string
    children: ReactNode
}

export function FormDialog({
    title,
    onClose,
    onSubmit,
    submitting,
    blocked,
    submitLabel = "Salvar",
    children,
}: FormDialogProps) {
    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden! sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>
                <form noValidate onSubmit={onSubmit} className="contents">
                    <DialogScrollArea>
                        <FieldGroup>{children}</FieldGroup>
                    </DialogScrollArea>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={submitting || blocked}>
                            {submitting ? "Salvando..." : submitLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
