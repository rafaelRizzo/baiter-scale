// Endereço da escala sem login: copiar, abrir e (admin) trocar.
import { useState } from "react"
import { toast } from "sonner"
import { ConfirmDeleteDialog } from "@/components/shared/dialogs/confirm-delete-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { usePublicLink } from "@/hooks/use-data"
import { useSave } from "@/hooks/use-save"

export function PublicLinkDialog({ canRotate, onClose }: { canRotate: boolean; onClose: () => void }) {
    const save = useSave()
    const { data: token } = usePublicLink(true)
    const [confirming, setConfirming] = useState(false)
    const url = token ? `${window.location.origin}/publico/${token}` : ""
    // só existe com HTTPS ou localhost; na rede local a pessoa copia do campo
    const canCopy = !!navigator.clipboard

    return (
        <>
            {/* irmãos, nunca um diálogo dentro do outro: este some enquanto a confirmação está aberta */}
            <Dialog open={!confirming} onOpenChange={(open) => !open && onClose()}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Link público da escala</DialogTitle>
                        <DialogDescription>
                            Quem tiver o endereço vê nomes, datas e folgas sem entrar. Saldos e observações não
                            aparecem.
                        </DialogDescription>
                    </DialogHeader>
                    <Input readOnly value={url} aria-label="Endereço público" onFocus={(e) => e.target.select()} />
                    <DialogFooter>
                        {canRotate ? (
                            <Button variant="ghost" className="mr-auto" onClick={() => setConfirming(true)}>
                                Gerar novo link
                            </Button>
                        ) : null}
                        {canCopy ? (
                            <Button
                                variant="outline"
                                disabled={!url}
                                onClick={async () => {
                                    await navigator.clipboard.writeText(url)
                                    toast.success("Link copiado")
                                }}
                            >
                                Copiar
                            </Button>
                        ) : null}
                        {url ? (
                            <a href={url} target="_blank" rel="noreferrer" className={buttonVariants()}>
                                Abrir
                            </a>
                        ) : null}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <ConfirmDeleteDialog
                open={confirming}
                onOpenChange={setConfirming}
                title="Gerar novo link?"
                description="O endereço atual para de funcionar para todos que já o têm."
                confirmLabel="Gerar"
                onConfirm={() => save("post", "/shifts/public-link", undefined, "Novo link gerado")}
            />
        </>
    )
}
