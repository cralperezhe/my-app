import { Pressable, StyleSheet, Text, View } from 'react-native'
import { registerAccount, type AuthSession } from '../authService'
import {
    AccountForm,
    FormError,
    useAccountForm,
} from '../components/AccountForm'
import { AuthButton, TextAction } from '../components/AuthControls'
import AuthIcon from '../components/AuthIcon'
import AuthLayout from '../components/AuthLayout'
import PasswordStrength from '../components/PasswordStrength'
import { authColors as c } from '../theme'

type Props = {
    onLogin: () => void
    onLegal: (kind: 'terms' | 'privacy') => void
    onAuthenticated: (session: AuthSession) => void
    register?: typeof registerAccount
}

export default function RegisterScreen({
    onLogin,
    onLegal,
    onAuthenticated,
    register = registerAccount,
}: Props) {
    const form = useAccountForm({
        registering: true,
        authenticate: register,
        onAuthenticated,
    })
    const { values, errors, loading } = form
    return (
        <AuthLayout>
            <AccountForm form={form} />
            {!errors.password && (
                <PasswordStrength password={values.password} />
            )}
            <View style={s.consent}>
                <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel="Acepto los Términos de uso y el Aviso de privacidad"
                    accessibilityState={{
                        checked: values.accepted,
                        disabled: loading,
                    }}
                    disabled={loading}
                    onPress={() => form.update('accepted', !values.accepted)}
                    style={s.checkTarget}
                >
                    <View
                        style={[
                            s.checkbox,
                            values.accepted && s.checked,
                            !!errors.accepted && s.invalid,
                        ]}
                    >
                        {values.accepted && (
                            <AuthIcon
                                name="check"
                                size={17}
                                color={c.surface}
                            />
                        )}
                    </View>
                </Pressable>
                <Text style={s.copy}>
                    Acepto los{' '}
                    <Text
                        accessibilityRole="link"
                        style={s.link}
                        onPress={() => onLegal('terms')}
                    >
                        Términos de uso
                    </Text>{' '}
                    y el{' '}
                    <Text
                        accessibilityRole="link"
                        style={s.link}
                        onPress={() => onLegal('privacy')}
                    >
                        Aviso de privacidad
                    </Text>
                    .
                </Text>
            </View>
            <FormError message={errors.accepted} />
            <View style={s.footer}>
                <FormError message={form.failure} />
                <AuthButton
                    label="Crear cuenta"
                    onPress={form.submit}
                    loading={loading}
                    loadingLabel="Creando cuenta…"
                />
                <View style={s.switchRow}>
                    <Text style={s.question}>¿Ya tienes cuenta? </Text>
                    <TextAction onPress={onLogin} disabled={loading}>
                        Inicia sesión
                    </TextAction>
                </View>
            </View>
        </AuthLayout>
    )
}

const s = StyleSheet.create({
    consent: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 12,
        marginLeft: -10,
        gap: 2,
        minHeight: 44,
    },
    checkTarget: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderWidth: 1.5,
        borderColor: c.muted,
        borderRadius: 8,
        backgroundColor: c.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checked: { backgroundColor: c.primary, borderColor: c.primary },
    invalid: { borderColor: c.error },
    copy: {
        flex: 1,
        marginTop: 10,
        fontSize: 14,
        lineHeight: 21,
        color: c.muted,
    },
    link: { fontWeight: '600', color: c.link },
    footer: { marginTop: 'auto', paddingTop: 24, gap: 4 },
    switchRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
    },
    question: { fontSize: 15, color: c.muted },
})
