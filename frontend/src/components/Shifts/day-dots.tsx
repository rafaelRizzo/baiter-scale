// Bolinhas do calendário compacto: entram e saem animadas quando o filtro por pessoa muda.
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { personDot, personRing } from "@/lib/person-color"
import { cn } from "@/lib/utils"
import type { CalendarPerson } from "./shift-calendar"

type DayDotsProps = { working: CalendarPerson[]; onCall: CalendarPerson[]; unassigned: boolean }

export function DayDots({ working, onCall, unassigned }: DayDotsProps) {
    const reduce = useReducedMotion()
    const items = [
        ...(unassigned ? [{ key: "none", width: 12, className: "h-1 rounded-sm bg-amber-500" }] : []),
        ...working.map((p) => ({ key: p.id, width: 6, className: cn("size-1.5 rounded-full", personDot(p.color)) })),
        ...onCall.map((p) => ({
            key: `call-${p.id}`,
            width: 6,
            className: cn("size-1.5 rounded-full border", personRing(p.color)),
        })),
    ]

    return (
        <span aria-hidden className="flex h-1.5 items-center">
            <AnimatePresence initial={false}>
                {items.map((item) => (
                    // a largura anima junto para as vizinhas deslizarem em vez de pular
                    <motion.span
                        key={item.key}
                        className={cn("shrink-0", item.className)}
                        initial={{ width: 0, marginInline: 0, scale: 0, opacity: 0 }}
                        animate={{ width: item.width, marginInline: 1, scale: 1, opacity: 1 }}
                        exit={{ width: 0, marginInline: 0, scale: 0, opacity: 0 }}
                        transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.3, bounce: 0.25 }}
                    />
                ))}
            </AnimatePresence>
        </span>
    )
}
