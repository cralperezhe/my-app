import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Alert, AppState, type AppStateStatus } from 'react-native'
import {
    createNavigationContainerRef,
    NavigationContainer,
} from '@react-navigation/native'
import {
    authenticateAsync,
    type LocalAuthenticationResult,
} from 'expo-local-authentication'
import { revokeSession, signIn, validateSession } from '../../auth/authService'
import { readSessionToken, writeSessionToken } from '../../auth/sessionStorage'
import RootNavigator, { type RootRoutes } from '../RootNavigator'

jest.mock('@expo/vector-icons', () => ({
    Feather: () => null,
    MaterialCommunityIcons: () => null,
}))
jest.mock('expo-local-authentication', () => ({ authenticateAsync: jest.fn() }))
jest.mock('../../auth/authService', () => ({
    signIn: jest.fn(),
    validateSession: jest.fn(),
    revokeSession: jest.fn(),
}))
jest.mock('../../auth/sessionStorage', () => ({
    readSessionToken: jest.fn(),
    writeSessionToken: jest.fn(),
}))

const prompt = jest.mocked(authenticateAsync)
const check = jest.mocked(validateSession)
const user = { id: '1', email: 'ana@example.com' }
const token = 'example-session-token'
const press = (name: string) =>
    fireEvent.press(screen.getByRole('button', { name }))
let changeState: (state: AppStateStatus) => Promise<void>

beforeEach(() => {
    jest.clearAllMocks()
    const listeners = jest.spyOn(AppState, 'addEventListener')
    changeState = async (state) => {
        await act(async () => {
            for (const [event, listener] of listeners.mock.calls) {
                if (event === 'change')
                    (listener as (value: AppStateStatus) => void)(state)
            }
        })
    }
    jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    jest.mocked(readSessionToken).mockResolvedValue({ token, faceID: true })
    jest.mocked(writeSessionToken).mockResolvedValue(undefined)
    jest.mocked(revokeSession).mockResolvedValue(undefined)
    prompt.mockResolvedValue({ success: false, error: 'user_cancel' })
    check.mockResolvedValue(user)
})
afterEach(() => {
    jest.restoreAllMocks()
})

async function setup() {
    const ref = createNavigationContainerRef<RootRoutes>()
    await render(
        <NavigationContainer ref={ref}>
            <RootNavigator />
        </NavigationContainer>
    )
    return ref
}

it('starts locked without a back route and allows another attempt after cancelling Face ID', async () => {
    const ref = await setup()
    expect(ref.getCurrentRoute()?.name).toBe('Locked')
    expect(ref.canGoBack()).toBe(false)
    expect(
        screen.getByRole('header', { name: 'Lumi está bloqueado' })
    ).toBeVisible()
    expect(
        screen.queryByText('Gastos', { includeHiddenElements: true })
    ).toBeNull()
    expect(prompt).toHaveBeenCalledWith(
        expect.objectContaining({ disableDeviceFallback: true })
    )
    expect(check).not.toHaveBeenCalled()
    await changeState('inactive')
    await changeState('active')
    expect(prompt).toHaveBeenCalledTimes(1)
    prompt.mockResolvedValueOnce({ success: true })
    await press('Desbloquear con Face ID')
    expect(check).toHaveBeenCalledWith(token)
    expect(ref.getCurrentRoute()?.name).toBe('gastos')
    expect(ref.canGoBack()).toBe(false)
    expect(JSON.stringify(ref.getRootState())).not.toContain(token)
})

it('requires the system prompt for the passcode and keeps the app locked on network errors', async () => {
    prompt.mockResolvedValueOnce({ success: false, error: 'lockout' })
    const ref = await setup()
    expect(screen.getByRole('alert')).toHaveTextContent(
        /Face ID está bloqueado/
    )
    prompt.mockResolvedValue({ success: true })
    check.mockRejectedValueOnce(new Error('Revisa tu conexión a internet.'))
    await press('Usar código del iPhone')
    expect(prompt).toHaveBeenLastCalledWith(
        expect.objectContaining({ disableDeviceFallback: false })
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/conexión/)
    expect(ref.getCurrentRoute()?.name).toBe('Locked')
    await press('Usar código del iPhone')
    expect(ref.getCurrentRoute()?.name).toBe('gastos')
})

it('opens immediately after login and restores the selected tab only after reauthentication', async () => {
    jest.mocked(readSessionToken).mockResolvedValue(null)
    jest.mocked(signIn).mockResolvedValue({
        token,
        user: { id: '1', email: 'ana@example.com' },
    })
    const ref = await setup()
    await press('Ya tengo cuenta')
    await fireEvent.changeText(
        screen.getByLabelText('Correo electrónico'),
        'ana@example.com'
    )
    await fireEvent.changeText(
        screen.getByLabelText('Contraseña'),
        'MiClave123'
    )
    await press('Iniciar sesión')
    expect(writeSessionToken).toHaveBeenCalledWith(token)
    expect(prompt).not.toHaveBeenCalled()
    await act(async () => ref.navigate('Main', { screen: 'ajustes' }))
    await changeState('inactive')
    expect(ref.getCurrentRoute()?.name).toBe('Locked')
    await changeState('background')
    expect(prompt).not.toHaveBeenCalled()
    prompt.mockResolvedValueOnce({ success: true })
    await changeState('active')
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(ref.getCurrentRoute()?.name).toBe('ajustes')
})

it('rejects an expired session after successful device authentication', async () => {
    prompt.mockResolvedValueOnce({ success: true })
    check.mockResolvedValueOnce(false)
    const ref = await setup()
    expect(ref.getCurrentRoute()?.name).toBe('Welcome')
    expect(writeSessionToken).toHaveBeenCalledWith(null)
    expect(Alert.alert).toHaveBeenCalledWith(
        'Tu sesión terminó',
        expect.any(String)
    )
})

it('discards late biometric results after backgrounding and does not overlap prompts', async () => {
    let resolve!: (result: LocalAuthenticationResult) => void
    prompt.mockImplementationOnce(
        () =>
            new Promise((done) => {
                resolve = done
            })
    )
    const ref = await setup()
    expect(
        screen.getByRole('button', { name: 'Usar código del iPhone' })
    ).toBeDisabled()
    await changeState('background')
    await changeState('active')
    expect(prompt).toHaveBeenCalledTimes(1)
    await act(async () => resolve({ success: true }))
    expect(prompt).toHaveBeenCalledTimes(2)
    expect(check).not.toHaveBeenCalled()
    expect(ref.getCurrentRoute()?.name).toBe('Locked')
})

it('clears the local session and ignores a late validation after logout', async () => {
    let finish!: (valid: typeof user | false) => void
    prompt.mockResolvedValueOnce({ success: true })
    check.mockImplementationOnce(
        () =>
            new Promise<typeof user | false>((done) => {
                finish = done
            })
    )
    const ref = await setup()
    expect(screen.getByText('Verificando tu sesión…')).toBeVisible()
    await press('Cerrar sesión')
    expect(writeSessionToken).toHaveBeenCalledWith(null)
    expect(revokeSession).toHaveBeenCalledWith(token)
    await act(async () => finish(user))
    expect(ref.getCurrentRoute()?.name).toBe('Welcome')
    expect(ref.canGoBack()).toBe(false)
})

it('clears the token even when the server cannot confirm logout', async () => {
    jest.mocked(revokeSession).mockRejectedValueOnce(new Error('Sin conexión'))
    const ref = await setup()
    await press('Cerrar sesión')
    expect(writeSessionToken).toHaveBeenCalledWith(null)
    expect(ref.getCurrentRoute()?.name).toBe('Welcome')
    expect(Alert.alert).toHaveBeenCalledWith(
        'Sesión cerrada en este iPhone',
        expect.any(String)
    )
})

it('requires confirmation to disable the device lock and signs out from Settings', async () => {
    prompt.mockResolvedValueOnce({ success: true })
    const ref = await setup()
    await act(async () => ref.navigate('Main', { screen: 'ajustes' }))
    const toggle = () =>
        screen.getByRole('switch', { name: 'Bloqueo con Face ID' })
    expect(toggle()).toBeChecked()
    await fireEvent.press(toggle())
    expect(writeSessionToken).not.toHaveBeenCalled()
    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2]
    await act(async () =>
        buttons?.find((b) => b.text === 'Desactivar')?.onPress?.()
    )
    expect(writeSessionToken).toHaveBeenCalledWith(token, false)
    expect(toggle()).not.toBeChecked()
    await changeState('background')
    await changeState('active')
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(check).toHaveBeenCalledTimes(2)
    expect(ref.getCurrentRoute()?.name).toBe('ajustes')
    await press('Cerrar sesión')
    expect(revokeSession).toHaveBeenCalledWith(token)
    expect(ref.getCurrentRoute()?.name).toBe('Welcome')
    expect(ref.canGoBack()).toBe(false)
})

it('hides amounts across both financial tabs until the user reveals them', async () => {
    prompt.mockResolvedValueOnce({ success: true })
    const ref = await setup()
    expect(screen.getAllByText('$0.00').length).toBeGreaterThan(0)
    await act(async () => ref.navigate('Main', { screen: 'ajustes' }))
    await fireEvent.press(
        screen.getByRole('switch', { name: 'Ocultar montos al abrir' })
    )
    expect(
        screen.getByRole('switch', { name: 'Ocultar montos al abrir' })
    ).toBeChecked()
    await act(async () => ref.navigate('Main', { screen: 'tarjetas' }))
    expect(screen.queryAllByText(/\$[0-9]/)).toHaveLength(0)
    await act(async () => ref.navigate('Main', { screen: 'gastos' }))
    expect(screen.queryAllByText(/\$[0-9]/)).toHaveLength(0)
    await press('Mostrar montos')
    expect(screen.getAllByText('$0.00').length).toBeGreaterThan(0)
})
