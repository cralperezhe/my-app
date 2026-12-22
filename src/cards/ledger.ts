export const banks = ['BBVA', 'Nu'] as const
export type Bank = (typeof banks)[number]
export const colors = {
    Compras: '#E88756',
    Comida: '#5B3FD6',
    Transporte: '#287BED',
    Ocio: '#DD527C',
    Servicios: '#13A58D',
    Otros: '#918CA1',
}
export type Category = keyof typeof colors
export const categories = Object.keys(colors) as Category[]
export type Entry = {
    category: Category | 'Pago'
    amount: number
    note: string
    date: number
}
export type Card = {
    limit: number
    opening: number
    cutoff: number
    payment: number
    entries: Entry[]
}
export type Cards = Partial<Record<Bank, Card>>
export function balance(card: Card) {
    return card.entries.reduce(
        (sum, e) => sum + (e.category === 'Pago' ? -e.amount : e.amount),
        card.opening
    )
}
export function breakdown(entries: Entry[]) {
    const sums = new Map<Category, number>()
    for (const e of entries)
        if (e.category !== 'Pago')
            sums.set(e.category, (sums.get(e.category) ?? 0) + e.amount)
    const total = Array.from(sums.values()).reduce((a, b) => a + b, 0)
    return {
        total,
        rows: Array.from(sums, ([category, amount]) => ({
            category,
            amount,
            ratio: amount / total,
        })).sort((a, b) => b.amount - a.amount),
    }
}
export function nextDate(day: number, now: Date, offset = 0) {
    const y = now.getFullYear(),
        m = now.getMonth() + offset
    const date = new Date(
        y,
        m,
        Math.min(day, new Date(y, m + 1, 0).getDate()),
        9
    )
    if (!offset && date.getDate() < now.getDate()) return nextDate(day, now, 1)
    return date
}
export function reminderDates(day: number, advance: number, now: Date) {
    const result: Date[] = []
    for (let i = 0; i < 14 && result.length < 12; i++) {
        const target = nextDate(day, now, i)
        target.setDate(target.getDate() - advance)
        if (target > now && target.getTime() !== result.at(-1)?.getTime())
            result.push(target)
    }
    return result
}
