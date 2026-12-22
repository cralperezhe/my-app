import {
    CryptoDigestAlgorithm,
    digestStringAsync,
    randomUUID,
} from 'expo-crypto'
import { Platform } from 'react-native'
import { exchangeIdentity } from './authService'

export const googleEnabled =
    Platform.OS === 'ios' &&
    Boolean(
        process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID &&
        process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
    )

export async function socialLogin(provider: 'Apple' | 'Google') {
    if (provider === 'Apple') {
        const apple: typeof import('expo-apple-authentication') = require('expo-apple-authentication')
        if (!(await apple.isAvailableAsync()))
            throw new Error('Este dispositivo no admite el acceso con Apple.')
        const nonce = randomUUID()
        const { identityToken, fullName } = await apple
            .signInAsync({
                nonce: await digestStringAsync(
                    CryptoDigestAlgorithm.SHA256,
                    nonce
                ),
                requestedScopes: [
                    apple.AppleAuthenticationScope.EMAIL,
                    apple.AppleAuthenticationScope.FULL_NAME,
                ],
            })
            .catch((error) => {
                if (error.code === 'ERR_REQUEST_CANCELED')
                    return { identityToken: null, fullName: null }
                throw new Error('No se pudo iniciar sesión con Apple.')
            })
        if (!identityToken) return null
        const name = [fullName?.givenName, fullName?.familyName]
            .filter(Boolean)
            .join(' ')
        return exchangeIdentity('apple', { identityToken, nonce, name })
    }
    if (!googleEnabled) throw new Error('Falta configurar Google.')
    const {
        GoogleSignin,
    }: typeof import('@react-native-google-signin/google-signin') = require('@react-native-google-signin/google-signin')
    GoogleSignin.configure({
        iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    })
    const result = await GoogleSignin.signIn().catch(() => {
        throw new Error('No se pudo iniciar sesión con Google.')
    })
    if (result.type === 'cancelled') return null
    if (!result.data.idToken)
        throw new Error('Google no confirmó la identidad.')
    return exchangeIdentity('google', { identityToken: result.data.idToken })
}
