export type LoginValues = { email: string; password: string }
export type RegistrationValues = LoginValues & { name: string }
export type RegistrationForm = RegistrationValues & { accepted: boolean }
export type FormErrors = Partial<Record<keyof RegistrationForm, string>>

export function validateEmail(value: string): string | undefined {
    const email = value.trim()
    if (!email) return 'Escribe tu correo electrónico.'
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
        return 'Escribe un correo electrónico válido.'
}

export function validateLogin({ email, password }: LoginValues) {
    const errors: Partial<LoginValues> = {}
    const emailError = validateEmail(email)
    if (emailError) errors.email = emailError
    if (!password) errors.password = 'Escribe tu contraseña.'
    return errors
}

const minimumLength = 10

export function validateNewPassword(password: string) {
    if (!password) return 'Escribe tu contraseña.'
    if (password.length < minimumLength) return 'Usa al menos 10 caracteres.'
    if (password.length > 200) return 'Usa como máximo 200 caracteres.'
}

export function validateRegistration(values: RegistrationForm): FormErrors {
    const errors: FormErrors = validateLogin(values)
    if (!values.name.trim()) errors.name = 'Escribe tu nombre.'
    const problem = validateNewPassword(values.password)
    if (problem) errors.password = problem
    if (!values.accepted)
        errors.accepted =
            'Acepta los términos y el aviso de privacidad para continuar.'
    return errors
}

// Los consejos de seguridad son opcionales. La API solo exige la longitud.
export function passwordStrength(password: string) {
    if (password.length > 200)
        return { level: 0, hint: 'Usa como máximo 200 caracteres.' }
    if (password.length < minimumLength)
        return { level: password ? 1 : 0, hint: 'Usa al menos 10 caracteres.' }
    const mixedCase =
        /[a-záéíóúñ]/.test(password) && /[A-ZÁÉÍÓÚÑ]/.test(password)
    const number = /\d/.test(password)
    const symbol = /[^\p{L}\p{N}\s]/u.test(password)
    const variety = [mixedCase, number, symbol].filter(Boolean).length
    if (variety < 2)
        return {
            level: 2,
            hint: 'Seguridad media. Combina mayúsculas, minúsculas, números y símbolos.',
        }
    if (variety === 3) return { level: 4, hint: 'Seguridad excelente.' }
    const suggestion = !symbol
        ? 'Agrega un símbolo'
        : !number
          ? 'Agrega un número'
          : 'Combina mayúsculas y minúsculas'
    return {
        level: 3,
        hint: `Seguridad buena. ${suggestion} para hacerla excelente.`,
    }
}
