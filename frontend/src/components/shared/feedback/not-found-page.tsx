// Tela de 404 da raiz das rotas: Dither de fundo (mesmo cartão da tela de erro), código grande, explicação curta e saídas (voltar ou ir ao início).
import { Link, useRouter } from "@tanstack/react-router"
import { ArrowLeftIcon, HouseIcon } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { Dither } from "@/components/ui/dither"

// Tema escuro atual (a classe `dark` no <html>, a mesma que o ThemeProvider põe), acompanhando a troca de tema
const subscribeDark = (notify: () => void) => {
    const observer = new MutationObserver(notify)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
}
const isDark = () => document.documentElement.classList.contains("dark")

export function NotFoundPage() {
    const dark = useSyncExternalStore(subscribeDark, isDark, () => false)
    const router = useRouter()
    const reduce = useReducedMotion()

    return (
        <div className="bg-background relative flex min-h-svh items-center justify-center overflow-hidden p-6">
            {/* escuro: paleta própria do orbit. Claro: uma cor só, que desenha sobre fundo limpo (a paleta é escura nos dois temas) */}
            <Dither
                pattern="orbit"
                dotSize={2}
                speed={reduce ? 0 : 1}
                colors={dark ? undefined : "currentColor"}
                className="text-sky-500"
            />
            <motion.div
                className="bg-background/90 relative flex w-full max-w-md flex-col items-center gap-3 rounded-2xl border p-8 text-center backdrop-blur-sm"
                initial={reduce ? false : { opacity: 0, y: 12, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.4, ease: "easeOut" }}
            >
                <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide">
                    ERRO 404
                </span>
                <p
                    aria-hidden
                    className="from-foreground to-foreground/30 bg-linear-to-b bg-clip-text text-8xl leading-none font-bold tracking-tighter text-transparent tabular-nums"
                >
                    404
                </p>
                <h1 className="text-2xl font-bold tracking-tight">Página não encontrada</h1>
                <p className="text-muted-foreground text-sm text-balance">
                    O endereço pode estar errado ou a página foi movida.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                    <Button variant="outline" onClick={() => router.history.back()}>
                        <ArrowLeftIcon />
                        Voltar
                    </Button>
                    <Button render={<Link to="/" />}>
                        <HouseIcon />
                        Ir para o início
                    </Button>
                </div>
            </motion.div>
        </div>
    )
}
