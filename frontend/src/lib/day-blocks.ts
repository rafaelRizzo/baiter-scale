// Saldo em blocos de um dia de folga (8 h): só os que a pessoa tem, o último pela fração.
const DAY = 480

export const blockFills = (minutes: number) =>
    Array.from({ length: Math.max(0, Math.ceil(minutes / DAY)) }, (_, i) => Math.min(1, minutes / DAY - i))
