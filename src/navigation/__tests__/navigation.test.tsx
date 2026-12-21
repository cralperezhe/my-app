import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Alert } from 'react-native'
import {
    createNavigationContainerRef,
    NavigationContainer,
} from '@react-navigation/native'
import App from '../../../App'
import RootNavigator, { type RootRoutes } from '../RootNavigator'
import {
    recoverPassword,
    signIn,
    registerAccount,
    type AuthSession,
} from '../../auth/authService'

jest.mock('../../auth/authService', () => ({
    recoverPassword: jest.fn(),
    signIn: jest.fn(),
    registerAccount: jest.fn(),
}))
jest.mock('@expo/vector-icons', () => ({
    Feather: () => null,
    MaterialCommunityIcons: () => null,
}))

const press = (name: string) =>
    fireEvent.press(screen.getByRole('button', { name }))
const session: AuthSession = {
    token: 'test',
    user: { id: '1', email: 'ana@example.com' },
}

async function setup() {
    const ref = createNavigationContainerRef<RootRoutes>()
    await render(
        <NavigationContainer ref={ref}>
            <RootNavigator />
        </NavigationContainer>
    )
    return ref
}

async function fillCredentials() {
    await fireEvent.changeText(
        screen.getByLabelText('Correo electrónico'),
        session.user.email
    )
    await fireEvent.changeText(
        screen.getByLabelText('Contraseña'),
        'MiClave123'
    )
}

it('navigates from welcome to login and back', async () => {
    await render(<App />)
    expect(screen.getByText('Reparte tu quincena')).toBeVisible()
    await fireEvent.press(
        screen.getByRole('button', { name: 'Ya tengo cuenta' })
    )
    expect(screen.getByRole('header', { name: 'Inicia sesión' })).toBeVisible()
    await fireEvent.press(
        screen.getByRole('button', { name: 'Volver a bienvenida' })
    )
    expect(screen.getByRole('button', { name: 'Comenzar' })).toBeVisible()
})

describe('Recuperar acceso', () => {
    afterEach(() => {
        jest.mocked(recoverPassword).mockReset()
        jest.restoreAllMocks()
    })

    it('opens with only the login email and leaves the original draft intact when closed', async () => {
        const ref = await setup()
        await press('Ya tengo cuenta')
        await fillCredentials()
        await press('Mostrar contraseña')
        await press('¿Olvidaste tu contraseña?')
        expect(ref.getCurrentRoute()?.params).toEqual({
            email: session.user.email,
        })
        expect(
            screen.getByRole('header', { name: 'Recupera tu acceso' })
        ).toBeVisible()
        const field = screen.getByLabelText('Correo electrónico')
        expect(field).toHaveProp('value', session.user.email)
        await fireEvent.changeText(field, 'otro@example.com')
        await press('Cerrar recuperación de acceso')
        expect(ref.getCurrentRoute()?.name).toBe('Login')
        expect(screen.getByLabelText('Correo electrónico')).toHaveProp(
            'value',
            session.user.email
        )
        expect(screen.getByLabelText('Contraseña')).toHaveProp(
            'secureTextEntry',
            true
        )
        expect(screen.getByLabelText('Contraseña')).toHaveProp(
            'value',
            'MiClave123'
        )
    })

    it('validates the email and matching passwords before asking for Face ID', async () => {
        const ref = await setup()
        await press('Ya tengo cuenta')
        await press('¿Olvidaste tu contraseña?')
        const field = screen.getByLabelText('Correo electrónico')
        await press('Guardar con Face ID')
        expect(screen.getByText('Escribe tu correo electrónico.')).toBeVisible()
        await fireEvent.changeText(field, 'ana@')
        const password = screen.getByLabelText('Nueva contraseña')
        const confirmation = screen.getByLabelText('Confirma tu contraseña')
        expect(password).toHaveProp('secureTextEntry', true)
        expect(confirmation).toHaveProp('secureTextEntry', true)
        await fireEvent.changeText(password, 'abc')
        await fireEvent(confirmation, 'submitEditing')
        expect(screen.getByText('Usa al menos 10 caracteres.')).toBeVisible()
        expect(
            screen.getByText('Escribe un correo electrónico válido.')
        ).toBeVisible()
        await fireEvent.changeText(field, ' ana@example.com ')
        expect(
            screen.queryByText('Escribe un correo electrónico válido.')
        ).toBeNull()
        await fireEvent.changeText(password, 'UnaClave1234')
        await fireEvent.changeText(confirmation, 'otra')
        await press('Guardar con Face ID')
        expect(screen.getByText('Las contraseñas no coinciden.')).toBeVisible()
        expect(recoverPassword).not.toHaveBeenCalled()
        await press('Volver a iniciar sesión')
        expect(ref.getCurrentRoute()?.name).toBe('Login')
        await press('¿Olvidaste tu contraseña?')
        expect(screen.getByLabelText('Correo electrónico')).toHaveProp(
            'value',
            ''
        )
        await act(async () => ref.goBack())
        expect(ref.getCurrentRoute()?.name).toBe('Login')
        await act(async () => ref.goBack())
        expect(ref.getCurrentRoute()?.name).toBe('Welcome')
    })

    it('allows retry after cancelling Face ID and returns to a clean login on success', async () => {
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
        let finish!: () => void
        jest.mocked(recoverPassword)
            .mockRejectedValueOnce(
                new Error('No se pudo confirmar tu identidad con Face ID.')
            )
            .mockImplementationOnce(
                () =>
                    new Promise<void>((resolve) => {
                        finish = resolve
                    })
            )
        const ref = await setup()
        await press('Ya tengo cuenta')
        await fillCredentials()
        await press('¿Olvidaste tu contraseña?')
        await fireEvent.changeText(
            screen.getByLabelText('Correo electrónico'),
            'otra@example.com'
        )
        await fireEvent.changeText(
            screen.getByLabelText('Nueva contraseña'),
            'NuevaClave123'
        )
        const confirmation = screen.getByLabelText('Confirma tu contraseña')
        await fireEvent.changeText(confirmation, 'NuevaClave123')
        await press('Guardar con Face ID')
        expect(screen.getByRole('alert')).toHaveTextContent(
            /No se pudo confirmar/
        )
        expect(alert).not.toHaveBeenCalled()
        await fireEvent(confirmation, 'submitEditing')
        expect(
            screen.getByRole('button', { name: 'Guardar con Face ID' })
        ).toBeDisabled()
        await act(async () => ref.goBack())
        expect(ref.getCurrentRoute()?.name).toBe('RecoverAccess')
        expect(recoverPassword).toHaveBeenCalledTimes(2)
        expect(recoverPassword).toHaveBeenLastCalledWith(
            'otra@example.com',
            'NuevaClave123'
        )
        await act(async () => finish())
        expect(ref.getCurrentRoute()?.name).toBe('Login')
        expect(screen.getByLabelText('Correo electrónico')).toHaveProp(
            'value',
            'otra@example.com'
        )
        expect(screen.getByLabelText('Contraseña')).toHaveProp('value', '')
        expect(JSON.stringify(ref.getRootState())).not.toContain(
            'NuevaClave123'
        )
        expect(alert).toHaveBeenCalledTimes(1)
        expect(alert).toHaveBeenCalledWith(
            'Contraseña actualizada',
            expect.any(String),
            expect.any(Array)
        )
    })
})
it('opens registration from welcome and login and returns to the right screen', async () => {
    await render(<App />)
    await press('Comenzar')
    expect(screen.getByRole('header', { name: 'Crea tu cuenta' })).toBeVisible()
    await press('Volver a bienvenida')
    await press('Ya tengo cuenta')
    await press('Crear cuenta')
    await press('Volver a iniciar sesión')
    expect(screen.getByRole('header', { name: 'Inicia sesión' })).toBeVisible()
    await press('Crear cuenta')
    await press('Inicia sesión')
    expect(screen.getByRole('header', { name: 'Inicia sesión' })).toBeVisible()
})

it('returns to a draft without stacking duplicate forms or leaving the password exposed', async () => {
    const ref = await setup()
    await press('Comenzar')
    await fireEvent.changeText(screen.getByLabelText('¿Cómo te llamas?'), 'Ana')
    await fillCredentials()
    await press('Mostrar contraseña')
    await press('Inicia sesión')
    expect(screen.getByLabelText('Contraseña')).toHaveProp('value', '')
    await press('Volver a crear cuenta')
    expect(screen.getByLabelText('Contraseña')).toHaveProp(
        'secureTextEntry',
        true
    )
    await press('Inicia sesión')
    await press('Crear cuenta')
    expect(screen.getByLabelText('¿Cómo te llamas?')).toHaveProp('value', 'Ana')
    await act(async () => ref.goBack())
    expect(ref.getCurrentRoute()?.name).toBe('Welcome')
    expect(ref.canGoBack()).toBe(false)
})

it('protects a pending submission against system back and allows back after a rejection', async () => {
    const ref = await setup()
    let reject!: (error: Error) => void
    jest.mocked(signIn).mockImplementationOnce(
        () =>
            new Promise((_resolve, fail) => {
                reject = fail
            })
    )
    await press('Ya tengo cuenta')
    await fillCredentials()
    await press('Iniciar sesión')
    await act(async () => ref.goBack())
    expect(ref.getCurrentRoute()?.name).toBe('Login')
    await act(async () => reject(new Error('Sin conexión')))
    expect(screen.getByText('Sin conexión')).toBeVisible()
    await act(async () => ref.goBack())
    expect(ref.getCurrentRoute()?.name).toBe('Welcome')
})

it.each(['login', 'register'])(
    'removes the auth history after %s and opens Gastos',
    async (mode) => {
        const ref = await setup()
        if (mode === 'login') {
            jest.mocked(signIn).mockResolvedValueOnce(session)
            await press('Ya tengo cuenta')
            await fillCredentials()
            await press('Iniciar sesión')
        } else {
            jest.mocked(registerAccount).mockResolvedValueOnce(session)
            await press('Comenzar')
            await fireEvent.changeText(
                screen.getByLabelText('¿Cómo te llamas?'),
                'Ana'
            )
            await fillCredentials()
            await fireEvent.press(screen.getByRole('checkbox'))
            await press('Crear cuenta')
        }
        expect(ref.getCurrentRoute()?.name).toBe('gastos')
        expect(ref.canGoBack()).toBe(false)
        expect(
            screen.queryByText('Comenzar', { includeHiddenElements: true })
        ).toBeNull()
        await act(async () => ref.navigate('Main', { screen: 'tarjetas' }))
        expect(ref.getCurrentRoute()?.name).toBe('tarjetas')
        await act(async () => ref.goBack())
        expect(ref.getCurrentRoute()?.name).toBe('gastos')
        await act(async () => ref.navigate('Main', { screen: 'ajustes' }))
        expect(ref.getCurrentRoute()?.name).toBe('ajustes')
        expect(screen.getByText(session.user.email)).toBeVisible()
        await act(async () => ref.goBack())
        expect(ref.canGoBack()).toBe(false)
    }
)
