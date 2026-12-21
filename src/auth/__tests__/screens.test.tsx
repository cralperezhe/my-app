import { act, fireEvent, screen } from '@testing-library/react-native'
import { renderAccount } from './renderAccount'
import LoginScreen from '../screens/LoginScreen'
const session = {
    token: 'test-token',
    user: { id: '1', email: 'ana@example.com' },
}
const props = () => ({
    onRegister: jest.fn(),
    onRecover: jest.fn(),
    onSocial: jest.fn(),
    onAuthenticated: jest.fn(),
    authenticate: jest.fn(),
})
async function fill() {
    await fireEvent.changeText(
        screen.getByLabelText('Correo electrónico'),
        'ana@example.com'
    )
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'password')
}
it('shows validation errors without sending credentials', async () => {
    const callbacks = props()
    await renderAccount(<LoginScreen {...callbacks} />)
    await fireEvent.press(
        screen.getByRole('button', { name: 'Iniciar sesión' })
    )
    expect(screen.getByText('Escribe tu correo electrónico.')).toBeVisible()
    expect(screen.getByText('Escribe tu contraseña.')).toBeVisible()
    expect(callbacks.authenticate).not.toHaveBeenCalled()
})
it('toggles password visibility without losing its value', async () => {
    await renderAccount(<LoginScreen {...props()} />)
    await fill()
    expect(screen.getByLabelText('Contraseña')).toHaveProp(
        'secureTextEntry',
        true
    )
    await fireEvent.press(
        screen.getByRole('button', { name: 'Mostrar contraseña' })
    )
    expect(screen.getByLabelText('Contraseña')).toHaveProp(
        'secureTextEntry',
        false
    )
    expect(screen.getByLabelText('Contraseña')).toHaveProp('value', 'password')
    await fireEvent.press(
        screen.getByRole('button', { name: 'Ocultar contraseña' })
    )
    expect(screen.getByLabelText('Contraseña')).toHaveProp(
        'secureTextEntry',
        true
    )
})
it('prevents duplicate submissions and calls success only after authentication', async () => {
    const callbacks = props()
    let resolve!: (value: typeof session) => void
    callbacks.authenticate.mockImplementation(
        () =>
            new Promise((done) => {
                resolve = done
            })
    )
    await renderAccount(<LoginScreen {...callbacks} />)
    await fill()
    await fireEvent.press(
        screen.getByRole('button', { name: 'Iniciar sesión' })
    )
    expect(
        screen.getByRole('button', { name: 'Iniciar sesión' })
    ).toBeDisabled()
    await fireEvent(screen.getByLabelText('Contraseña'), 'submitEditing')
    expect(callbacks.authenticate).toHaveBeenCalledTimes(1)
    expect(callbacks.onAuthenticated).not.toHaveBeenCalled()
    await act(async () => resolve(session))
    expect(callbacks.onAuthenticated).toHaveBeenCalledWith(session)
    expect(screen.getByLabelText('Contraseña')).toHaveProp('value', '')
})
it('shows a failed login and allows retry', async () => {
    const callbacks = props()
    callbacks.authenticate
        .mockRejectedValueOnce(new Error('Correo o contraseña incorrectos.'))
        .mockResolvedValueOnce(session)
    await renderAccount(<LoginScreen {...callbacks} />)
    await fill()
    await fireEvent.press(
        screen.getByRole('button', { name: 'Iniciar sesión' })
    )
    expect(screen.getByText('Correo o contraseña incorrectos.')).toBeVisible()
    expect(callbacks.onAuthenticated).not.toHaveBeenCalled()
    await fireEvent.press(
        screen.getByRole('button', { name: 'Iniciar sesión' })
    )
    expect(callbacks.onAuthenticated).toHaveBeenCalledWith(session)
})
it('connects recovery, social, and registration actions', async () => {
    const callbacks = props()
    await renderAccount(<LoginScreen {...callbacks} />)
    await fireEvent.press(
        screen.getByRole('button', { name: '¿Olvidaste tu contraseña?' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Apple' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Google' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(callbacks.onRecover).toHaveBeenCalledTimes(1)
    expect(callbacks.onRegister).toHaveBeenCalledTimes(1)
    expect(callbacks.onSocial.mock.calls).toEqual([['Apple'], ['Google']])
})
