import { useRef, useState } from 'react'
import {
    useNavigation,
    useNavigationState,
    usePreventRemove,
    useRoute,
} from '@react-navigation/native'
import {
    AccessibilityInfo,
    Keyboard,
    StyleSheet,
    Text,
    type TextInputInstance,
    View,
} from 'react-native'
import {
    AuthField,
    AuthIconButton,
    EmailField,
    PasswordField,
} from './AuthControls'
import type { AuthSession } from '../authService'
import {
    validateLogin,
    validateRegistration,
    type RegistrationForm,
    type FormErrors,
    type RegistrationValues,
} from '../validation'
import { authColors as c } from '../theme'

type Options = {
    initialEmail?: string
    registering: boolean
    authenticate: (values: RegistrationValues) => Promise<AuthSession>
    onAuthenticated: (session: AuthSession) => void
}

export function useAccountForm({
    initialEmail = '',
    registering,
    authenticate,
    onAuthenticated,
}: Options) {
    const [values, setValues] = useState<RegistrationForm>({
        name: '',
        email: initialEmail,
        password: '',
        accepted: false,
    })
    const [errors, setErrors] = useState<FormErrors>({})
    const [failure, setFailure] = useState('')
    const [loading, setLoading] = useState(false)
    const busy = useRef(false)
    const nameRef = useRef<TextInputInstance>(null)
    const emailRef = useRef<TextInputInstance>(null)
    const passwordRef = useRef<TextInputInstance>(null)
    // Bloquea también el gesto de iOS y Atrás de Android durante el envío.
    usePreventRemove(loading, () => {})

    function update<K extends keyof RegistrationForm>(
        key: K,
        value: RegistrationForm[K]
    ) {
        setValues((previous) => ({ ...previous, [key]: value }))
        setErrors((previous) => ({ ...previous, [key]: undefined }))
        setFailure('')
    }
    async function submit() {
        if (busy.current) return
        const problems: FormErrors = registering
            ? validateRegistration(values)
            : validateLogin(values)
        setErrors(problems)
        const first =
            problems.name ??
            problems.email ??
            problems.password ??
            problems.accepted
        if (first) {
            if (problems.name) nameRef.current?.focus()
            else if (problems.email) emailRef.current?.focus()
            else if (problems.password) passwordRef.current?.focus()
            else Keyboard.dismiss()
            AccessibilityInfo.announceForAccessibility(first)
            return
        }
        busy.current = true
        setLoading(true)
        setFailure('')
        Keyboard.dismiss()
        try {
            const { name, email, password } = values
            const session = await authenticate({ name, email, password })
            setValues((previous) => ({ ...previous, password: '' }))
            onAuthenticated(session)
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'No pudimos completar la solicitud. Inténtalo de nuevo.'
            setFailure(message)
            AccessibilityInfo.announceForAccessibility(message)
        } finally {
            busy.current = false
            setLoading(false)
        }
    }
    return {
        registering,
        values,
        errors,
        failure,
        loading,
        update,
        submit: () => {
            void submit()
        },
        nameRef,
        emailRef,
        passwordRef,
    }
}

export function AccountForm({
    form,
}: {
    form: ReturnType<typeof useAccountForm>
}) {
    const navigation = useNavigation()
    const route = useRoute()
    const previous = useNavigationState((state) => {
        const index = state.routes.findIndex((item) => item.key === route.key)
        return state.routes[index - 1]?.name
    })
    const backLabel =
        previous === 'Register'
            ? 'Volver a crear cuenta'
            : previous === 'Login'
              ? 'Volver a iniciar sesión'
              : 'Volver a bienvenida'
    const {
        registering,
        values,
        update,
        errors,
        loading,
        nameRef,
        emailRef,
        passwordRef,
        submit,
    } = form
    return (
        <>
            <AuthIconButton
                icon="back"
                onPress={navigation.goBack}
                disabled={loading}
                label={backLabel}
            />
            <Text accessibilityRole="header" style={s.title}>
                {registering ? 'Crea tu cuenta' : 'Inicia sesión'}
            </Text>
            <Text style={[s.subtitle, !registering && s.loginSubtitle]}>
                {registering
                    ? 'Guarda tu plan y tus tarjetas de forma segura.'
                    : 'Entra para ver tu plan y tus tarjetas.'}
            </Text>
            <View style={s.form}>
                {registering && (
                    <AuthField
                        ref={nameRef}
                        testID="name"
                        label="¿Cómo te llamas?"
                        icon="user"
                        placeholder="Tu nombre"
                        value={values.name}
                        onChangeText={(value) => update('name', value)}
                        error={errors.name}
                        autoCapitalize="words"
                        autoComplete="name"
                        textContentType="name"
                        maxLength={80}
                        returnKeyType="next"
                        submitBehavior="submit"
                        onSubmitEditing={() => emailRef.current?.focus()}
                        editable={!loading}
                    />
                )}
                <EmailField
                    ref={emailRef}
                    testID="email"
                    value={values.email}
                    onChangeText={(value) => update('email', value)}
                    error={errors.email}
                    textContentType={registering ? 'emailAddress' : 'username'}
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    editable={!loading}
                />
                <PasswordField
                    ref={passwordRef}
                    testID="password"
                    label="Contraseña"
                    newPassword={registering}
                    placeholder={
                        registering ? 'Crea una contraseña' : 'Tu contraseña'
                    }
                    value={values.password}
                    onChangeText={(value) => update('password', value)}
                    error={errors.password}
                    returnKeyType={
                        registering && !values.accepted ? 'done' : 'go'
                    }
                    onSubmitEditing={
                        registering && !values.accepted
                            ? Keyboard.dismiss
                            : submit
                    }
                    editable={!loading}
                />
            </View>
        </>
    )
}

export function FormError({ message }: { message?: string }) {
    return message ? (
        <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={s.failure}
        >
            {message}
        </Text>
    ) : null
}

const s = StyleSheet.create({
    title: {
        fontSize: 34,
        lineHeight: 41,
        letterSpacing: -0.9,
        fontWeight: '700',
        color: c.ink,
        marginTop: 26,
    },
    subtitle: { fontSize: 17, lineHeight: 24, color: c.muted, marginTop: 4 },
    loginSubtitle: { fontSize: 18, lineHeight: 26 },
    form: { gap: 16, marginTop: 30 },
    failure: { color: c.error, fontSize: 14, lineHeight: 20, marginTop: 8 },
})
