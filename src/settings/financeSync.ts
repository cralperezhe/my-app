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
        if (response.status === 401) throw new SyncFailure('Sesión caducada')
        if (!response.ok)
            throw new Error(
                'No se pudo sincronizar ' + response.status + ' ' + path
            )
        return await response.json()
    } finally {
        clearTimeout(timeout)
    }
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
        ![14, 15, 16].includes(data.split)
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
    p: Preferences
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
    if (remote && JSON.stringify(remote.data) === JSON.stringify(data))
        return { kind: 'saved', version: latest }
    if (remote && latest > version)
        return { kind: pending(p) ? 'conflict' : 'download', remote }
    if (!pending(p)) return { kind: 'saved', version }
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
