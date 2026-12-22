import {
    finance,
    localChange,
    pending,
    restored,
    synchronize,
} from '../financeSync'
import { defaults } from '../preferences'
import { initialPlan } from '../../expenses/plan'

jest.mock('expo-crypto', () => ({
    randomUUID: () => require('node:crypto').randomUUID(),
}))
const original = process.env.EXPO_PUBLIC_API_URL
const local = {
    ...defaults,
    hidden: true,
    plan: initialPlan,
    cards: {
        Nu: {
            payment: 5,
            cutoff: 20,
            limit: 300000,
            opening: 1000,
            entries: [
                {
                    note: 'Café',
                    amount: 5500,
                    date: 1735600000000,
                    category: 'Comida' as const,
                },
            ],
        },
    },
}
const entity = 'LumiFinance'
const record = {
    entity,
    recordId: '1f7286e3-f269-45f5-9513-56ae77c9fe4f',
    version: 2,
    data: finance(local),
}
const reply = (changes: object[]) =>
    ({ ok: true, json: async () => ({ entity, changes }) }) as Response
beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'https://example.com'
})
afterEach(() => {
    jest.restoreAllMocks()
    if (original) process.env.EXPO_PUBLIC_API_URL = original
    else delete process.env.EXPO_PUBLIC_API_URL
})
it('retains offline changes across restarts and retries a lost receipt without duplicating', async () => {
    const queued = localChange(
        { ...defaults, sync: { version: 1, pending: false } },
        local
    )
    const send = jest
        .spyOn(globalThis, 'fetch')
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(reply([record]))
    await expect(synchronize('token', queued)).rejects.toThrow('offline')
    const loaded = JSON.parse(JSON.stringify(queued))
    expect(pending(loaded)).toBe(true)
    expect(await synchronize('token', loaded)).toEqual({
        kind: 'saved',
        version: 2,
    })
    expect(send).toHaveBeenCalledTimes(2)
})
it('restores financial data without overriding device privacy or reminders', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(reply([record]))
    const device = { ...defaults, hidden: true, payment: false }
    const result = await synchronize('token', device)
    if (result.kind !== 'download') throw new Error('Expected download')
    expect(restored(device, result.remote)).toEqual({
        ...local,
        payment: false,
        sync: { version: 2, pending: false },
    })
})
it('never silently replaces local data when both devices changed', async () => {
    const send = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(reply([record]))
    const result = await synchronize('token', { ...local, currency: 'EUR' })
    expect(result.kind).toBe('conflict')
    expect(send).toHaveBeenCalledTimes(1)
})
it('migrates existing local data without sending private device settings', async () => {
    const send = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(reply([]))
        .mockImplementationOnce(async (_, options) => {
            const [op] = JSON.parse(String(options?.body)).changes
            expect(op.data).toEqual({
                plan: local.plan,
                cards: local.cards,
                currency: 'MXN',
                split: 15,
            })
            expect(op.baseVersion).toBe(0)
            return {
                ok: true,
                json: async () => ({
                    results: [
                        { opId: op.opId, status: 'accepted', version: 1 },
                    ],
                }),
            } as Response
        })
    expect(await synchronize('token', local)).toEqual({
        kind: 'saved',
        version: 1,
    })
    expect(send).toHaveBeenCalledTimes(2)
})
if (process.env.LUMI_TEST_ORIGIN)
    it('round trips through the local Express and MongoDB fixture', async () => {
        process.env.EXPO_PUBLIC_API_URL = process.env.LUMI_TEST_ORIGIN
        // El preset de React Native reemplaza fetch. Para esta prueba usamos HTTP local.
        const token = process.env.LUMI_TEST_SESSION!
        const origin = process.env.LUMI_TEST_ORIGIN!
        if (new URL(origin).hostname !== '127.0.0.1')
            throw new Error('Local tests only')
        const http = jest.requireActual<typeof import('node:http')>('node:http')
        jest.spyOn(globalThis, 'fetch').mockImplementation(
            (url, options) =>
                new Promise((resolve, reject) => {
                    const req = http.request(
                        String(url),
                        {
                            method: options?.method,
                            headers: options?.headers as Record<string, string>,
                        },
                        (res) => {
                            let body = ''
                            res.setEncoding('utf8')
                            res.on('data', (chunk) => {
                                body += chunk
                            })
                            res.on('end', () =>
                                resolve({
                                    ok: res.statusCode === 200,
                                    status: res.statusCode,
                                    json: async () => JSON.parse(body),
                                } as Response)
                            )
                        }
                    )
                    req.on('error', reject)
                    req.end(options?.body)
                })
        )
        expect(await synchronize(token, local)).toEqual({
            kind: 'saved',
            version: 1,
        })
        const second = await synchronize(token, defaults)
        if (second.kind !== 'download') throw new Error('Expected download')
        const device = restored(defaults, second.remote)
        expect(device.cards).toEqual(local.cards)
        expect(device.hidden).toBe(false)
        expect(
            await synchronize(token, localChange(device, { currency: 'USD' }))
        ).toEqual({ kind: 'saved', version: 2 })
        expect(
            (await synchronize(token, localChange(device, { split: 14 }))).kind
        ).toBe('conflict')
    })
it('does not push an obsolete snapshot after the editor was opened', async () => {
    const send = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(reply([]))
    await expect(synchronize('token', local, () => false)).rejects.toThrow(
        'Cambio sustituido'
    )
    expect(send).toHaveBeenCalledTimes(1)
})
it('recognizes the same snapshot despite a different field order', async () => {
    const data = {
        ...record.data,
        plan: { amounts: local.plan.amounts, income: local.plan.income },
    }
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        reply([{ ...record, data }])
    )
    expect(await synchronize('token', local)).toEqual({
        kind: 'saved',
        version: 2,
    })
})

it.each([
    { cards: { BBVA: { limit: 100 } } },
    { plan: { income: 1, amounts: [0] } },
    { plan: { ...initialPlan, subsections: { 0: [null] } } },
])('keeps invalid downloads out of local storage', async (invalid) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        reply([{ ...record, data: { ...record.data, ...invalid } }])
    )
    await expect(synchronize('token', defaults)).rejects.toThrow(
        'Respuesta inválida'
    )
})
