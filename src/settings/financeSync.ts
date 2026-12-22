import { banks, categories, balance, type Card } from '../cards/ledger'
import { sections, allocated, type Plan } from '../expenses/plan'
import { randomUUID } from 'expo-crypto'
import { serverUrl } from '../auth/authService'
import type { Preferences } from './preferences'

export type Finance = Pick<Preferences, 'currency' | 'split' | 'plan' | 'cards'>
export type Remote = { version: number; data: Finance }
const entity = 'LumiFinance'
const recordId = '1f7286e3-f269-45f5-9513-56ae77c9fe4f'

export function finance({
    currency,
    split,
    plan,
    cards,
}: Preferences): Finance {
    return { currency, split, ...(plan && { plan }), ...(cards && { cards }) }
}
export function pending(p: Preferences) {
    return (
        p.sync?.pending ??
        Boolean(p.plan || p.cards || p.currency !== 'MXN' || p.split !== 15)
    )
}
export function localChange(p: Preferences, change: Partial<Preferences>) {
    const next = { ...p, ...change }
    if (change.plan || change.cards || change.currency || change.split)
        next.sync = { version: p.sync?.version ?? 0, pending: true }
    return next
}
export function restored(p: Preferences, remote: Remote): Preferences {
    const { plan, cards, ...local } = p
    return {
        ...local,
        ...remote.data,
        sync: { version: remote.version, pending: false },
    }
}
export class SyncFailure extends Error {}
export class SessionExpired extends SyncFailure {}

function canonical(value: unknown) {
    return JSON.stringify(value, (_, item) =>
        item && typeof item === 'object' && !Array.isArray(item)
            ? Object.fromEntries(
                  Object.keys(item)
                      .sort()
                      .map((key) => [key, item[key]])
              )
            : item
    )
}
async function request(token: string, path: string, body?: object) {
    const origin = serverUrl(process.env.EXPO_PUBLIC_API_URL, 'me')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    try {
        const response = await fetch(origin + '/api/sync/' + path, {
            method: body ? 'POST' : 'GET',
            headers: {
                Authorization: 'Bearer ' + token,
                'Content-Type': 'application/json',
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        })
        if (response.status === 401) throw new SessionExpired('Sesión caducada')
        if (!response.ok)
            throw new Error(
                'No se pudo sincronizar ' + response.status + ' ' + path
            )
        return await response.json()
    } finally {
        clearTimeout(timeout)
    }
}
// Verificar la estructura antes de sustituir la copia local en SecureStore.
function amount(n: number) {
    return Number.isSafeInteger(n) && n >= 0 && n < 1e12
}
function validPlan(plan: Plan) {
    if (
        !plan ||
        !amount(plan.income) ||
        !Array.isArray(plan.amounts) ||
        plan.amounts.length !== sections.length ||
        !plan.amounts.every(amount)
    )
        return false
    const groups = plan.subsections
    if (groups === undefined) return true
    return (
        !!groups &&
        typeof groups === 'object' &&
        !Array.isArray(groups) &&
        Object.entries(groups).every(
            ([key, items]) =>
                /^[0-4]$/.test(key) &&
                Array.isArray(items) &&
                items.every(
                    (item) =>
                        typeof item?.name === 'string' &&
                        item.name.trim() &&
                        amount(item.amount)
                ) &&
                allocated(items) <= plan.amounts[Number(key)]
        )
    )
}
function validCard(card: Card) {
    return (
        !!card &&
        amount(card.limit) &&
        card.limit > 0 &&
        amount(card.opening) &&
        [card.payment, card.cutoff].every(
            (day) => Number.isInteger(day) && day >= 1 && day <= 31
        ) &&
        Array.isArray(card.entries) &&
        card.entries.every(
            (e) =>
                e &&
                amount(e.amount) &&
                e.amount > 0 &&
                typeof e.note === 'string' &&
                Number.isSafeInteger(e.date) &&
                (e.category === 'Pago' || categories.includes(e.category))
        ) &&
        balance(card) >= 0
    )
}
function validCards(cards: Finance['cards']) {
    return (
        !!cards &&
        typeof cards === 'object' &&
        !Array.isArray(cards) &&
        Object.keys(cards).every((k) => banks.some((bank) => bank === k)) &&
        Object.values(cards).every(validCard)
    )
}
function parse(record: any): Remote {
    const data = record?.data
    if (
        record?.entity !== entity ||
        record.recordId !== recordId ||
        record.deleted ||
        !Number.isSafeInteger(record.version) ||
        record.version < 1 ||
        !['MXN', 'USD', 'EUR'].includes(data?.currency) ||
        ![14, 15, 16].includes(data.split) ||
        (data.plan !== undefined && !validPlan(data.plan)) ||
        (data.cards !== undefined && !validCards(data.cards))
    )
        throw new SyncFailure('Respuesta inválida')
    return { version: record.version, data: finance(data) }
}
export type Result =
    | { kind: 'conflict'; remote: Remote }
    | { kind: 'download'; remote: Remote }
    | { kind: 'saved'; version: number }
export async function synchronize(
    token: string,
    p: Preferences,
    isCurrent: () => boolean = () => true
): Promise<Result> {
    const page = await request(token, 'pull?entity=' + entity)
    if (
        page.entity !== entity ||
        !Array.isArray(page.changes) ||
        page.changes.length > 1 ||
        page.hasMore
    )
        throw new SyncFailure('Actualiza la API')
    const remote = page.changes.length ? parse(page.changes[0]) : undefined
    const version = p.sync?.version ?? 0
    const latest = remote?.version ?? 0
    if (latest < version) throw new SyncFailure('Versión remota anterior')
    const data = finance(p)
    // Un reintento tras perder la confirmación no debe duplicar el movimiento.
    if (remote && canonical(remote.data) === canonical(data))
        return { kind: 'saved', version: latest }
    if (remote && latest > version)
        return { kind: pending(p) ? 'conflict' : 'download', remote }
    if (!pending(p)) return { kind: 'saved', version }
    if (!isCurrent()) throw new SyncFailure('Cambio sustituido')
    const opId = randomUUID()
    const reply = await request(token, 'push', {
        changes: [
            {
                entity,
                recordId,
                opId,
                op: 'upsert',
                baseVersion: version,
                data,
            },
        ],
    })
    const result = reply.results?.[0]
    if (result?.opId !== opId) throw new Error('Respuesta incompleta')
    if (result.status === 'conflict')
        return { kind: 'conflict', remote: parse(result.record) }
    if (result.status === 'rejected')
        throw new SyncFailure(result.reason || 'Datos rechazados')
    if (result.status !== 'accepted' || result.version !== version + 1)
        throw new Error('Versión inesperada')
    return { kind: 'saved', version: result.version }
}
