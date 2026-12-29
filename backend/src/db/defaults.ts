// O que já vem em um banco novo. Os símbolos I, M, FI, FM e S são usados pela lógica do app.
export const DEFAULT_TYPES = [
    { symbol: 'I', description: 'Folga inteira', minutes: -480 },
    { symbol: 'M', description: 'Folga meia', minutes: -240 },
    { symbol: 'FI', description: 'Feriado inteira (ganha)', minutes: 720 },
    { symbol: 'FM', description: 'Feriado meia (ganha)', minutes: 360 },
    { symbol: 'S', description: 'Caso especial', minutes: null },
]

export const DEFAULT_HOURS = [
    ...(['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const).map((day) => ({
        day,
        startsAt: '08:00',
        endsAt: '20:00',
    })),
    { day: 'saturday' as const, startsAt: '09:00', endsAt: '13:00' },
    { day: 'holiday' as const, startsAt: '08:00', endsAt: '14:00' },
]
