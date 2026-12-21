import { Platform } from 'react-native'
import * as Crypto from 'expo-crypto'
import * as LocalAuthentication from 'expo-local-authentication'
import * as SecureStore from 'expo-secure-store'

const options: SecureStore.SecureStoreOptions = {
    keychainService: 'lumi.recovery.v1',
    requireAuthentication: true,
    keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
    authenticationPrompt:
        'Confirma con Face ID para cambiar tu contraseña de Lumi.',
}

export async function supportsFaceID() {
    if (Platform.OS !== 'ios') return false
    try {
        const types =
            await LocalAuthentication.supportedAuthenticationTypesAsync()
        return (
            types.includes(
                LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
            ) && SecureStore.canUseBiometricAuthentication()
        )
    } catch {
        return false
    }
}

// Una entrada distinta por cuenta y servidor, sin exponer el correo en el nombre.
function itemName(origin: string, email: string) {
    return Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        JSON.stringify([origin, email.trim().toLowerCase()])
    )
}

export async function saveRecoveryKey(
    origin: string,
    email: string,
    key: string
) {
    const name = await itemName(origin, email)
    // Actualizar directamente una entrada protegida puede pedir Face ID al iniciar sesión.
    await SecureStore.deleteItemAsync(name, options)
    await SecureStore.setItemAsync(name, key, options)
}

export async function unlockRecoveryKey(origin: string, email: string) {
    if (!(await supportsFaceID())) {
        throw new Error(
            'Para recuperar tu acceso necesitas un iPhone con Face ID activo donde ya hayas iniciado sesión.'
        )
    }
    let key: string | null
    let name: string
    try {
        name = await itemName(origin, email)
        // Es el llavero quien exige la biometría al leer la clave.
        key = await SecureStore.getItemAsync(name, options)
    } catch {
        throw new Error(
            'No se pudo confirmar tu identidad con Face ID. Inténtalo de nuevo.'
        )
    }
    if (!key) {
        throw new Error(
            'Este iPhone no tiene una clave de recuperación para ese correo. Revisa la dirección o usa el iPhone donde iniciaste sesión.'
        )
    }
    return {
        key,
        remove: () => SecureStore.deleteItemAsync(name, options),
    }
}

export async function removeRecoveryKey(email: string) {
    const origin = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '')
    if (origin)
        await SecureStore.deleteItemAsync(
            await itemName(origin, email),
            options
        )
}
