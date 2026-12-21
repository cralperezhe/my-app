import { useEffect, useRef, useState } from 'react'
import { usePreventRemove } from '@react-navigation/native'
import {
    AccessibilityInfo,
    Keyboard,
    ScrollView,
    StyleSheet,
    Text,
    type TextInputInstance,
    View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
    AuthButton,
    PasswordField,
    AuthIconButton,
    EmailField,
    TextAction,
} from '../components/AuthControls'
import { authColors as c } from '../theme'
import { validateEmail, validateNewPassword } from '../validation'
import { recoverPassword } from '../authService'
import { FormError } from '../components/AccountForm'
import PasswordStrength from '../components/PasswordStrength'

type Fields = { email: string; password: string; confirmation: string }

export default function RecoverAccessScreen({
    initialEmail,
    onClose,
    onRecovered,
}: {
    initialEmail: string
    onClose: () => void
    onRecovered: (email: string) => void
}) {
    const { bottom } = useSafeAreaInsets()
    const emailRef = useRef<TextInputInstance>(null)
    const passwordRef = useRef<TextInputInstance>(null)
    const confirmationRef = useRef<TextInputInstance>(null)
    const busy = useRef(false)
    const [fields, setFields] = useState<Fields>({
        email: initialEmail,
        password: '',
        confirmation: '',
    })
    const [errors, setErrors] = useState<Partial<Fields>>({})
    const [failure, setFailure] = useState('')
    const [loading, setLoading] = useState(false)
    const [completed, setCompleted] = useState(false)
    usePreventRemove(loading, () => {})

    useEffect(() => {
        if (completed) onRecovered(fields.email.trim().toLowerCase())
    }, [completed, fields.email, onRecovered])

    function update(field: keyof Fields, value: string) {
        setFields((previous) => ({ ...previous, [field]: value }))
        setErrors((previous) => ({
            ...previous,
            [field]: undefined,
            ...(field === 'password' ? { confirmation: undefined } : {}),
        }))
        setFailure('')
    }

    async function submit() {
        if (busy.current || completed) return
        const { email, password, confirmation } = fields
        const problems = {
            email: validateEmail(email),
            password: validateNewPassword(password),
            confirmation: !confirmation
                ? 'Confirma tu nueva contraseña.'
                : confirmation !== password
                  ? 'Las contraseñas no coinciden.'
                  : undefined,
        }
        setErrors(problems)
        const first =
            problems.email ?? problems.password ?? problems.confirmation
        if (first) {
            const ref = problems.email
                ? emailRef
                : problems.password
                  ? passwordRef
                  : confirmationRef
            ref.current?.focus()
            AccessibilityInfo.announceForAccessibility(first)
            return
        }
        busy.current = true
        setLoading(true)
        setFailure('')
        Keyboard.dismiss()
        try {
            await recoverPassword(email, password)
            setFields({ email, password: '', confirmation: '' })
            setCompleted(true)
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.'
            setFailure(message)
            AccessibilityInfo.announceForAccessibility(message)
        } finally {
            busy.current = false
            setLoading(false)
        }
    }

    return (
        <ScrollView
            accessibilityViewIsModal
            onAccessibilityEscape={loading ? undefined : onClose}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentInsetAdjustmentBehavior="never"
            contentContainerStyle={[
                s.content,
                { paddingBottom: Math.max(bottom, 10) },
            ]}
        >
            <View style={s.header}>
                <Text accessibilityRole="header" style={s.title}>
                    Recupera tu acceso
                </Text>
                <AuthIconButton
                    icon="close"
                    label="Cerrar recuperación de acceso"
                    disabled={loading}
                    onPress={onClose}
                />
            </View>
            <Text style={s.description}>
                Elige una nueva contraseña y confirma el cambio con Face ID en
                el iPhone donde iniciaste sesión.
            </Text>
            <View style={s.form}>
                <EmailField
                    ref={emailRef}
                    testID="recovery-email"
                    value={fields.email}
                    error={errors.email}
                    editable={!loading}
                    onChangeText={(value) => update('email', value)}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    submitBehavior="submit"
                />
                <View>
                    <PasswordField
                        ref={passwordRef}
                        testID="recovery-password"
                        label="Nueva contraseña"
                        placeholder="Crea una contraseña"
                        newPassword
                        passwordLabel="nueva contraseña"
                        value={fields.password}
                        error={errors.password}
                        editable={!loading}
                        onChangeText={(value) => update('password', value)}
                        returnKeyType="next"
                        submitBehavior="submit"
                        onSubmitEditing={() => confirmationRef.current?.focus()}
                    />
                    {!errors.password && (
                        <PasswordStrength password={fields.password} />
                    )}
                </View>
                <PasswordField
                    ref={confirmationRef}
                    testID="recovery-confirmation"
                    label="Confirma tu contraseña"
                    placeholder="Repite la nueva contraseña"
                    newPassword
                    passwordLabel="confirmación de contraseña"
                    value={fields.confirmation}
                    error={errors.confirmation}
                    editable={!loading}
                    onChangeText={(value) => update('confirmation', value)}
                    returnKeyType="done"
                    onSubmitEditing={() => void submit()}
                />
            </View>
            <View style={s.actions}>
                <FormError message={failure} />
                <AuthButton
                    label="Guardar con Face ID"
                    loading={loading}
                    loadingLabel="Verificando…"
                    onPress={() => void submit()}
                />
                <View style={s.returnLink}>
                    <TextAction onPress={onClose} disabled={loading}>
                        Volver a iniciar sesión
                    </TextAction>
                </View>
            </View>
        </ScrollView>
    )
}

const s = StyleSheet.create({
    content: {
        flexGrow: 1,
        paddingTop: 24,
        paddingHorizontal: 22,
        width: '100%',
        maxWidth: 520,
        alignSelf: 'center',
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: {
        flex: 1,
        color: c.ink,
        fontSize: 22,
        lineHeight: 28,
        fontWeight: '700',
        letterSpacing: -0.5,
    },
    description: {
        marginTop: 6,
        marginBottom: 22,
        maxWidth: 300,
        color: c.muted,
        fontSize: 16,
        lineHeight: 24,
    },
    form: { gap: 16 },
    actions: { marginTop: 'auto', paddingTop: 20, gap: 6 },
    returnLink: { alignItems: 'center' },
})
