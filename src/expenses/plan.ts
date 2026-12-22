export const sections = [
    { name: 'Vivienda', detail: 'Renta · Luz · Internet', color: '#5B3FD6' },
    { name: 'Comida', detail: 'Despensa · Restaurantes', color: '#E88756' },
    {
        name: 'Transporte',
        detail: 'Gasolina · Estacionamiento',
        color: '#287BED',
    },
    { name: 'Tarjetas', detail: 'BBVA · Nu', color: '#13A58D' },
    { name: 'Ahorro', detail: 'Fondo de emergencia', color: '#DD527C' },
] as const

// Importes en centavos. El plan se repite en cada quincena.
export const initialPlan = {
    income: 1200000,
    amounts: [430000, 260000, 120000, 240000, 100000],
}
export type Subsection = { name: string; amount: number }
export type Plan = typeof initialPlan & {
    subsections?: Record<number, Subsection[]>
}

export function allocated(items: Subsection[] = []) {
    return items.reduce((sum, item) => sum + item.amount, 0)
}

export function totals(plan: Plan) {
    const assigned = plan.amounts.reduce((sum, n) => sum + n, 0)
    return {
        assigned,
        available: plan.income - assigned,
        progress:
            plan.income > 0
                ? Math.min(1, assigned / plan.income)
                : assigned > 0
                  ? 1
                  : 0,
    }
}

export function period(date: Date, split: number) {
    const month = date.toLocaleString('es-MX', { month: 'long' })
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    const first = date.getDate() <= split
    return (
        'Quincena del ' +
        (first ? 1 : split + 1) +
        ' al ' +
        (first ? split : last) +
        ' de ' +
        month
    )
}

export function cents(input: string) {
    const text = input.trim().replace(',', '.')
    if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(text)) return null
    const [whole, decimal = ''] = text.split('.')
    return Number(whole) * 100 + Number(decimal.padEnd(2, '0'))
}

export function moneyFormatter(currency: string) {
    const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
    })
    return (amount: number) =>
        (currency === 'USD' ? 'US' : '') + formatter.format(amount / 100)
}
