// Cores das pessoas: só tons do Tailwind, com a mesma receita do ToneBadge (fundo e borda iguais, texto no tom).
// A chave é o que fica gravado no banco; as classes são escritas por inteiro para o Tailwind encontrar.
export const PERSON_COLORS: Record<string, { name: string; surface: string; dot: string }> = {
    "#EF4444": {
        name: "Vermelho",
        surface:
            "border-red-500/20 bg-red-500/20 text-red-700 dark:border-red-400/20 dark:bg-red-400/20 dark:text-red-200",
        dot: "bg-red-500",
    },
    "#F97316": {
        name: "Laranja",
        surface:
            "border-orange-500/20 bg-orange-500/20 text-orange-700 dark:border-orange-400/20 dark:bg-orange-400/20 dark:text-orange-200",
        dot: "bg-orange-500",
    },
    "#D97706": {
        name: "Âmbar",
        surface:
            "border-amber-500/20 bg-amber-500/20 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/20 dark:text-amber-200",
        dot: "bg-amber-500",
    },
    "#16A34A": {
        name: "Esmeralda",
        surface:
            "border-emerald-500/20 bg-emerald-500/20 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/20 dark:text-emerald-200",
        dot: "bg-emerald-500",
    },
    "#0D9488": {
        name: "Turquesa",
        surface:
            "border-teal-500/20 bg-teal-500/20 text-teal-700 dark:border-teal-400/20 dark:bg-teal-400/20 dark:text-teal-200",
        dot: "bg-teal-500",
    },
    "#0284C7": {
        name: "Azul",
        surface:
            "border-sky-500/20 bg-sky-500/20 text-sky-700 dark:border-sky-400/20 dark:bg-sky-400/20 dark:text-sky-200",
        dot: "bg-sky-500",
    },
    "#4F46E5": {
        name: "Anil",
        surface:
            "border-indigo-500/20 bg-indigo-500/20 text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-400/20 dark:text-indigo-200",
        dot: "bg-indigo-500",
    },
    "#9333EA": {
        name: "Roxo",
        surface:
            "border-purple-500/20 bg-purple-500/20 text-purple-700 dark:border-purple-400/20 dark:bg-purple-400/20 dark:text-purple-200",
        dot: "bg-purple-500",
    },
    "#DB2777": {
        name: "Rosa",
        surface:
            "border-pink-500/20 bg-pink-500/20 text-pink-700 dark:border-pink-400/20 dark:bg-pink-400/20 dark:text-pink-200",
        dot: "bg-pink-500",
    },
}

export const personDot = (color: string | undefined) =>
    PERSON_COLORS[color?.toUpperCase() ?? ""]?.dot ?? "bg-muted-foreground"

// bolinha vazada (sobre aviso): o mesmo tom, só no contorno; classes por extenso para o Tailwind encontrar
const RINGS: Record<string, string> = {
    "bg-red-500": "border-red-500",
    "bg-orange-500": "border-orange-500",
    "bg-amber-500": "border-amber-500",
    "bg-emerald-500": "border-emerald-500",
    "bg-teal-500": "border-teal-500",
    "bg-sky-500": "border-sky-500",
    "bg-indigo-500": "border-indigo-500",
    "bg-purple-500": "border-purple-500",
    "bg-pink-500": "border-pink-500",
}
export const personRing = (color: string | undefined) => RINGS[personDot(color)] ?? "border-muted-foreground"

// cor gravada fora da paleta (escolhida antes dela) aparece neutra
export const personColor = (color: string | undefined) =>
    `border bg-clip-padding ${PERSON_COLORS[color?.toUpperCase() ?? ""]?.surface ?? "bg-muted"}`
