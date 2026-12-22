import { Alert } from 'react-native'
import {
    saveRecoveryKey,
    supportsFaceID,
    unlockRecoveryKey,
} from './recoveryKey'
import type { LoginValues, RegistrationValues } from './validation'
type Action =
    'apple' | 'google' | 'login' | 'register' | 'recover' | 'me' | 'logout'
export type AuthSession = {
    token: string
    user: { id: string; email: string; name?: string }
}
export function signIn(
    values: LoginValues,
    baseUrl = process.env.EXPO_PUBLIC_API_URL
) {
    return requestSession('login', values, baseUrl)
}

export function registerAccount(
    values: RegistrationValues,
    baseUrl = process.env.EXPO_PUBLIC_API_URL
) {
    return requestSession('register', values, baseUrl)
}

function failureMessage(status: number, operation: Action, reason?: string) {
    if ((operation === 'apple' || operation === 'google') && status === 409)
        return 'Ese correo ya tiene cuenta. Usa tu método original de acceso.'
    const action = {
        apple: 'iniciar sesión con Apple',
        google: 'iniciar sesión con Google',
        register: 'crear tu cuenta',
        login: 'iniciar sesión',
        recover: 'cambiar tu contraseña',
        me: 'verificar tu sesión',
        logout: 'cerrar la sesión en el servidor',
    }[operation]
    if (status === 429)
        return 'Demasiados intentos. Espera un minuto antes de volver a intentar.'
    if (status === 503 && reason === 'dns')
        return 'El servidor de Lumi no puede conectarse a la base de datos. Inténtalo más tarde.'
    if (status >= 500)
        return `No pudimos ${action}. El servidor de Lumi tiene un problema. Inténtalo más tarde.`
    if (operation === 'recover') {
        if (status === 401)
            return 'La clave de este iPhone caducó o ya se usó. Intenta con otro iPhone donde hayas iniciado sesión.'
        if (status === 404)
            return 'La recuperación con Face ID todavía no está disponible en el servidor.'
        if (status === 400) return 'Usa una contraseña de 10 a 200 caracteres.'
    } else if (operation === 'register') {
        if (status === 409)
            return 'Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.'
        if (status === 403) return 'El registro de cuentas está deshabilitado.'
        if (status === 400)
            return 'Revisa el correo y la contraseña e inténtalo de nuevo.'
    } else if (operation === 'login' && status === 401) {
        return 'Correo o contraseña incorrectos.'
    }
    return `El servidor de Lumi rechazó la solicitud para ${action}. Inténtalo más tarde.`
}

export function serverUrl(baseUrl: string | undefined, action: Action) {
    if (!baseUrl)
        throw new Error(
            action === 'recover'
                ? 'La recuperación aún no está disponible.'
                : action === 'register'
                  ? 'El registro aún no está disponible. Inténtalo más tarde.'
                  : 'El inicio de sesión aún no está disponible. Inténtalo más tarde.'
        )
    let url: URL
    try {
        url = new URL(baseUrl)
    } catch {
        throw new Error('La dirección del servidor de Lumi no es válida.')
    }
    if (url.protocol !== 'https:' && !(__DEV__ && url.protocol === 'http:'))
        throw new Error('No se pudo establecer una conexión segura.')
    return baseUrl.replace(/\/$/, '')
}

async function request(
    origin: string,
    action: Action,
    data?: object,
    token?: string
) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
        let response: Response
        try {
            response = await fetch(`${origin}/api/auth/${action}`, {
                method: action === 'me' ? 'GET' : 'POST',
                headers: {
                    ...(data && { 'Content-Type': 'application/json' }),
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
                body: data ? JSON.stringify(data) : undefined,
                signal: controller.signal,
            })
        } catch {
            if (controller.signal.aborted)
                throw new Error(
                    'El servidor de Lumi tardó demasiado en responder. Revisa tu conexión a internet e inténtalo de nuevo.'
                )
            throw new Error(
                'No pudimos conectar con Lumi. Revisa tu conexión a internet e inténtalo de nuevo.'
            )
        }
        if (action === 'me' && response.status === 401) return false
        if (!response.ok) {
            // El 503 de lumi-api incluye un motivo. Otros servidores pueden devolver HTML.
            const details =
                response.status === 503
                    ? await response.json().catch(() => null)
                    : null
            throw new Error(
                failureMessage(response.status, action, details?.reason)
            )
        }
        if (action === 'logout') return
        if (action === 'recover') {
            if (response.status !== 204)
                throw new Error(
                    'El servidor no confirmó el cambio. Intenta iniciar sesión con la nueva contraseña.'
                )
            return
        }
        return await response.json().catch(() => undefined)
    } finally {
        clearTimeout(timeout)
    }
}

function validateSessionResponse(result: any, registering: boolean) {
    if (
        typeof result?.token !== 'string' ||
        !result.token ||
        typeof result?.user?.id !== 'string' ||
        !result.user.id ||
        typeof result?.user?.email !== 'string' ||
        !result.user.email
    )
        throw new Error(
            registering
                ? 'El servidor no confirmó la sesión. Intenta iniciar sesión con tu correo antes de volver a registrarte.'
                : 'No pudimos verificar tu sesión. Inténtalo de nuevo.'
        )
}

export async function exchangeIdentity(
    provider: 'apple' | 'google',
    payload: { identityToken: string; name?: string; nonce?: string }
): Promise<AuthSession> {
    const result = await request(
        serverUrl(process.env.EXPO_PUBLIC_API_URL, provider),
        provider,
        payload
    )
    validateSessionResponse(result, false)
    return { token: result.token, user: result.user }
}

async function requestSession(
    action: 'login' | 'register',
    values: LoginValues | RegistrationValues,
    baseUrl: string | undefined
): Promise<AuthSession> {
    const origin = serverUrl(baseUrl, action)
    const registering = action === 'register'
    const enableRecovery = await supportsFaceID()
    const result = await request(origin, action, {
        email: values.email.trim().toLowerCase(),
        password: values.password,
        ...(registering && 'name' in values
            ? { name: values.name.trim().replace(/\s+/g, ' ') }
            : {}),
        ...(enableRecovery ? { enableRecovery: true } : {}),
    })
    validateSessionResponse(result, registering)
    if (
        enableRecovery &&
        typeof result.recoveryKey === 'string' &&
        result.recoveryKey
    ) {
        try {
            await saveRecoveryKey(origin, result.user.email, result.recoveryKey)
        } catch {
            Alert.alert(
                'Recuperación con Face ID no activada',
                'Puedes usar Lumi, pero no se pudo guardar la clave de recuperación en este iPhone. Vuelve a iniciar sesión para intentarlo de nuevo.'
            )
        }
    }
    return { token: result.token, user: result.user }
}

export async function recoverPassword(
    email: string,
    newPassword: string,
    baseUrl = process.env.EXPO_PUBLIC_API_URL
) {
    const origin = serverUrl(baseUrl, 'recover')
    const normalized = email.trim().toLowerCase()
    const unlocked = await unlockRecoveryKey(origin, normalized)
    await request(origin, 'recover', {
        email: normalized,
        newPassword,
        recoveryKey: unlocked.key,
    })
    // La API ya invalidó la clave. Un fallo de limpieza local no impide iniciar sesión.
    await unlocked.remove().catch(() => {})
}

export async function validateSession(
    token: string,
    baseUrl = process.env.EXPO_PUBLIC_API_URL
) {
    const result = await request(
        serverUrl(baseUrl, 'me'),
        'me',
        undefined,
        token
    )
    if (result === false) return false
    if (typeof result?.user?.id !== 'string' || !result.user.id) {
        throw new Error('No pudimos verificar tu sesión. Inténtalo de nuevo.')
    }
    if (typeof result.user.email !== 'string' || !result.user.email)
        throw new Error('No pudimos verificar tu correo.')
    return result.user as AuthSession['user']
}

export async function revokeSession(
    token: string,
    baseUrl = process.env.EXPO_PUBLIC_API_URL
) {
    await request(serverUrl(baseUrl, 'logout'), 'logout', undefined, token)
}
