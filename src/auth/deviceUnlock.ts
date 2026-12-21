import * as LocalAuthentication from 'expo-local-authentication'

export type UnlockMethod = 'face' | 'device'

export async function unlockDevice(method: UnlockMethod) {
    const face = method === 'face'
    const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Desbloquea Lumi para ver tus finanzas.',
        cancelLabel: 'Cancelar',
        disableDeviceFallback: face,
        fallbackLabel: face ? '' : 'Usar código del iPhone',
    }).catch(() => {
        throw new Error(
            'No pudimos abrir la autenticación del iPhone. Inténtalo de nuevo.'
        )
    })
    if (result.success) return true
    switch (result.error) {
        case 'app_cancel':
        case 'system_cancel':
        case 'user_cancel':
            return false
        case 'lockout':
            throw new Error('Face ID está bloqueado. Usa el código del iPhone.')
        case 'not_available':
        case 'not_enrolled':
            throw new Error(
                'Face ID no está disponible. Usa el código del iPhone.'
            )
        case 'passcode_not_set':
            throw new Error(
                'Configura un código en tu iPhone o cierra sesión para volver a entrar con tu contraseña.'
            )
        default:
            throw new Error(
                'No pudimos verificar tu identidad. Inténtalo de nuevo.'
            )
    }
}
