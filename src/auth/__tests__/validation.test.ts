import { validateLogin } from '../validation'

describe('login validation', () => {
    it('requires both credentials', () => {
        expect(validateLogin({ email: ' ', password: '' })).toEqual({
            email: 'Escribe tu correo electrónico.',
            password: 'Escribe tu contraseña.',
        })
    })
    it.each(['ana', 'ana@', '@example.com', 'ana @example.com'])(
        'rejects invalid email %s',
        (email) => {
            expect(
                validateLogin({ email, password: 'pass' }).email
            ).toBeDefined()
        }
    )
    it('accepts trimmed email and does not impose registration rules on existing passwords', () => {
        expect(
            validateLogin({ email: ' ana@example.com ', password: 'a' })
        ).toEqual({})
    })
})
