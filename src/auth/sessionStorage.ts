import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto'

// La recuperación tiene su propio llavero y exige biometría, sin alternativa de código.
const options = {
    keychainService: 'lumi.session.v1',
    keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
}

async function sessionKey() {
    const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '')
    if (Platform.OS !== 'ios' || !url) return null
    return digestStringAsync(CryptoDigestAlgorithm.SHA256, url)
}

export async function readSessionToken() {
    const key = await sessionKey()
    const stored = key ? await SecureStore.getItemAsync(key, options) : null
    if (!stored) return null
    // Los tokens de versiones anteriores siempre requieren desbloqueo.
    return stored.startsWith('unlocked:')
        ? { token: stored.slice(9), faceID: false }
        : { token: stored, faceID: true }
}

// Un cierre de sesión inmediato debe terminar después de la escritura del login.
let pending = Promise.resolve()
export function writeSessionToken(token: string | null, faceID = true) {
    const operation = pending.then(async () => {
        const key = await sessionKey()
        if (!key) return
        if (token)
            await SecureStore.setItemAsync(
                key,
                faceID ? token : 'unlocked:' + token,
                options
            )
        else await SecureStore.deleteItemAsync(key, options)
    })
    pending = operation.catch(() => {})
    return operation
}
