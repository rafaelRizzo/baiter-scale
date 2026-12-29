// Oferta de crédito FI ou FM depois de um feriado escalado. Nada é criado sem confirmação.
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { type EntryType, useEntries } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"
import { formatDate, formatDelta } from "@/lib/format"

type CreditDialogProps = {
    date: string
    collaboratorId: string
    name: string
    types: EntryType[]
    onClose: () => void
}

export function CreditDialog({ date, collaboratorId, name, types, onClose }: CreditDialogProps) {
    const save = useSave()
    const entries = useEntries(collaboratorId)
    const pending = entries.data?.find((e) => e.date === date && e.pending)
    const credit = async (type: EntryType) => {
        const body = { collaboratorId, date, typeId: type.id }
        // completa o pendente do dia em vez de deixar dois lançamentos
        const done = pending
            ? await save("put", `/entries/${pending.id}`, { ...body, note: pending.note ?? "" }, "Crédito lançado")
            : await save("post", "/entries", body, "Crédito lançado")
        if (done) onClose()
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            {/* sem corpo: sem o gap e a borda do cabeçalho sobraria uma faixa vazia, como no ConfirmDeleteDialog */}
            <DialogContent className="gap-0 sm:max-w-md">
                <DialogHeader className="border-b-0 pb-4">
                    <DialogTitle>Lançar crédito de feriado?</DialogTitle>
                    <DialogDescription>
                        {name} trabalha no feriado de {formatDate(date)}. Quantas horas entram no banco de folgas?
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Agora não
                    </Button>
                    {types
                        .filter((t) => t.symbol === "FI" || t.symbol === "FM")
                        .map((type) => (
                            <Button key={type.id} disabled={entries.isPending} onClick={() => credit(type)}>
                                {type.symbol === "FI" ? "Dia inteiro" : "Meio dia"} ({formatDelta(type.minutes ?? 0)})
                            </Button>
                        ))}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
