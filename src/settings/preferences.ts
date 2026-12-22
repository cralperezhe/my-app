import type { Cards } from '../cards/ledger'
import type { Plan } from '../expenses/plan'
import * as SecureStore from 'expo-secure-store'
import { digestStringAsync, CryptoDigestAlgorithm } from 'expo-crypto'

export const defaults = {
    hidden: false,
    payment: true,
    cutoff: false,
    days: 3,
    currency: 'MXN',
    split: 15,
}
export type Preferences = typeof defaults & {
    plan?: Plan
    cards?: Cards
    sync?: { version: number; pending: boolean }
}

async function key(id: string, origin: string | undefined) {
    return (
        'preferences.' +
        (await digestStringAsync(
            CryptoDigestAlgorithm.SHA256,
            JSON.stringify([origin, id])
        ))
    )
}

async function keys(id: string) {
    const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '')
    const primary = await key(id, url)
    return { primary, legacy: url ? await key(id, url + '/') : null }
}

export async function loadPreferences(id: string): Promise<Preferences> {
    const { primary, legacy } = await keys(id)
    let value = await SecureStore.getItemAsync(primary)
    if (!value && legacy) value = await SecureStore.getItemAsync(legacy)
    return value ? { ...defaults, ...JSON.parse(value) } : defaults
}
export async function savePreferences(id: string, value: Preferences | null) {
    const { primary, legacy } = await keys(id)
    if (value) await SecureStore.setItemAsync(primary, JSON.stringify(value))
    else
        await Promise.all([
            SecureStore.deleteItemAsync(primary),
            ...(legacy ? [SecureStore.deleteItemAsync(legacy)] : []),
        ])
}
