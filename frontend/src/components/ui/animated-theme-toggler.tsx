// Alternador de tema (Magic UI) com revelação circular via View Transitions, ligado ao ThemeProvider.
import { MoonIcon, SunIcon } from "lucide-react"
import { useCallback, useRef } from "react"
import { flushSync } from "react-dom"
import { themeTransition, useTheme } from "@/components/shared/providers/theme-provider"
import { cn } from "@/lib/utils"

type AnimatedThemeTogglerProps = {
    className?: string
    id?: string
    duration?: number
}

export function AnimatedThemeToggler({ className, id, duration = 400 }: AnimatedThemeTogglerProps) {
    const { theme, setTheme } = useTheme()
    const resolved = theme === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme
    const buttonRef = useRef<HTMLButtonElement>(null)
    const busyRef = useRef(false)
    const thumbRef = useRef<HTMLSpanElement>(null)

    const toggle = useCallback(() => {
        const button = buttonRef.current
        if (!button || busyRef.current) return
        const root = document.documentElement
        const next = root.classList.contains("dark") ? "light" : "dark"

        const apply = () => {
            root.classList.remove("light", "dark")
            root.classList.add(next)
            flushSync(() => setTheme(next))
        }

        if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            apply()
            return
        }

        const { top, left, width, height } = button.getBoundingClientRect()
        const x = left + width / 2
        const y = top + height / 2
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

        // a bolinha vira grupo próprio da transição: desliza de uma ponta à outra em vez de aparecer pronta
        if (thumbRef.current) thumbRef.current.style.viewTransitionName = "theme-thumb"
        busyRef.current = true
        themeTransition.active = true
        const transition = document.startViewTransition(apply)
        transition.finished.finally(() => {
            busyRef.current = false
            if (thumbRef.current) thumbRef.current.style.viewTransitionName = ""
            // folga para o clique tardio que ainda chega logo após o fim
            setTimeout(() => {
                themeTransition.active = false
            }, 150)
        })
        transition.ready.then(() => {
            document.documentElement.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
            )
        })
    }, [duration, setTheme])

    return (
        <button
            ref={buttonRef}
            type="button"
            role="switch"
            aria-checked={resolved === "dark"}
            aria-label="Tema escuro"
            onClick={toggle}
            id={id}
            className={cn(
                "group relative inline-flex h-7 w-[52px] shrink-0 items-center rounded-full bg-zinc-300 p-[3px] outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring/40 dark:bg-zinc-700",
                className
            )}
        >
            <span
                ref={thumbRef}
                className="pointer-events-none grid size-[22px] place-items-center rounded-full bg-white text-zinc-900 shadow-sm transition-transform duration-[350ms] ease-[cubic-bezier(.34,1.56,.64,1)] group-active:scale-x-110 dark:translate-x-6 motion-reduce:transition-none"
            >
                <SunIcon className="size-3.5 dark:hidden" />
                <MoonIcon className="hidden size-3.5 dark:block" />
            </span>
        </button>
    )
}
