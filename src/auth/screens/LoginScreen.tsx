import { useState, useRef } from 'react'
import { usePreventRemove } from '@react-navigation/native'
import { Platform } from 'react-native'
import { googleEnabled, socialLogin } from '../social'
import { Keyboard, StyleSheet, Text, View } from 'react-native'
import {
    AccountForm,
    FormError,
    useAccountForm,
} from '../components/AccountForm'
import { AuthButton, TextAction } from '../components/AuthControls'
import AuthLayout from '../components/AuthLayout'
import Svg, { Path } from 'react-native-svg'
import { authColors as c } from '../theme'
import { signIn, type AuthSession } from '../authService'

export default function LoginScreen({
    initialEmail,
    onRegister,
    onRecover,
    onSocial,
    onAuthenticated,
    authenticate = signIn,
}: {
    initialEmail?: string
    onRegister: () => void
    onRecover: (email: string) => void
    onSocial?: (provider: 'Apple' | 'Google') => void
    onAuthenticated: (session: AuthSession) => void
    authenticate?: typeof signIn
}) {
    const form = useAccountForm({
        initialEmail,
        registering: false,
        authenticate: ({ email, password }) =>
            authenticate({ email, password }),
        onAuthenticated,
    })
    const [social, setSocial] = useState(false)
    const [failure, setFailure] = useState('')
    const busy = useRef(false)
    usePreventRemove(social, () => {})
    const loading = form.loading || social
    const apple = Platform.OS === 'ios'
    const google = googleEnabled || !!onSocial
    async function connect(provider: 'Apple' | 'Google') {
        if (loading || busy.current) return
        if (onSocial) return onSocial(provider)
        busy.current = true
        Keyboard.dismiss()
        setFailure('')
        setSocial(true)
        try {
            const session = await socialLogin(provider)
            if (session) onAuthenticated(session)
        } catch (error) {
            setFailure(
                error instanceof Error
                    ? error.message
                    : 'No se pudo iniciar sesión.'
            )
        } finally {
            busy.current = false
            setSocial(false)
        }
    }
    return (
        <AuthLayout>
            <AccountForm form={form} />
            <View style={s.recover}>
                <TextAction
                    onPress={() => {
                        Keyboard.dismiss()
                        onRecover(form.values.email.trim())
                    }}
                    disabled={loading}
                >
                    ¿Olvidaste tu contraseña?
                </TextAction>
            </View>
            <FormError message={failure || form.failure} />
            <AuthButton
                label="Iniciar sesión"
                onPress={() => {
                    setFailure('')
                    form.submit()
                }}
                loadingLabel="Iniciando sesión…"
                loading={form.loading}
                disabled={social}
                style={s.submit}
            />
            {(apple || google) && (
                <>
                    <View style={s.divider}>
                        <View style={s.line} />
                        <Text style={s.dividerText}>o continúa con</Text>
                        <View style={s.line} />
                    </View>
                    <View style={s.social}>
                        {apple && (
                            <AuthButton
                                label="Apple"
                                variant="apple"
                                disabled={loading}
                                onPress={() => connect('Apple')}
                                style={s.socialButton}
                                icon={
                                    <Svg
                                        width={19}
                                        height={22}
                                        viewBox="0 0 24 24"
                                        accessible={false}
                                    >
                                        <Path
                                            fill="white"
                                            d="M17.1 12.5c0-2 1.6-3 1.7-3.1-1-1.5-2.6-1.7-3.2-1.7-1.4-.2-2.7.8-3.4.8-.7 0-1.8-.8-3-.8-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.3 2.9 2.2 1.2 0 1.6-.7 3.1-.7 1.4 0 1.8.7 3.1.7s2.1-1.1 2.8-2.2c.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.7-1-2.7-4.1ZM14.8 6.2c.7-.9 1.2-2.1 1.1-3.2-1.1 0-2.5.8-3.2 1.6-.7.8-1.3 2-1.2 3.1 1.2.1 2.5-.6 3.3-1.5Z"
                                        />
                                    </Svg>
                                }
                            />
                        )}
                        {google && (
                            <AuthButton
                                label="Google"
                                variant="secondary"
                                disabled={loading}
                                onPress={() => connect('Google')}
                                style={s.socialButton}
                                icon={
                                    <Text accessible={false} style={s.google}>
                                        G
                                    </Text>
                                }
                            />
                        )}
                    </View>
                </>
            )}
            <View style={s.footer}>
                <Text style={s.footerText}>¿Aún no tienes cuenta? </Text>
                <TextAction onPress={onRegister} disabled={loading}>
                    Crear cuenta
                </TextAction>
            </View>
        </AuthLayout>
    )
}
const s = StyleSheet.create({
    recover: { alignItems: 'flex-end', marginTop: 8 },
    submit: { marginTop: 12 },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginVertical: 26,
    },
    line: { flex: 1, height: 1, backgroundColor: c.line },
    dividerText: { fontSize: 13, color: c.muted },
    social: { flexDirection: 'row', gap: 12 },
    socialButton: {
        flex: 1,
        minHeight: 52,
        paddingHorizontal: 12,
        paddingVertical: 12,
    },
    google: { color: '#3478F6', fontSize: 18, fontWeight: '700' },
    footer: {
        marginTop: 'auto',
        paddingTop: 36,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
    },
    footerText: { fontSize: 15, color: c.muted },
})
