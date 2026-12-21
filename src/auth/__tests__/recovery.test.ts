import { Alert } from 'react-native'
import * as LocalAuthentication from 'expo-local-authentication'
import * as SecureStore from 'expo-secure-store'
import { recoverPassword, registerAccount, signIn } from '../authService'

jest.mock('expo-local-authentication', () => ({
    AuthenticationType: { FACIAL_RECOGNITION: 2 },
    supportedAuthenticationTypesAsync: jest.fn(),
}))
jest.mock('expo-secure-store', () => ({
    WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 6,
    canUseBiometricAuthentication: jest.fn(),
    setItemAsync: jest.fn(),
    getItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}))
jest.mock('expo-crypto', () => ({
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_algorithm: string, input: string) =>
        'digest-' + input,
}))

const origin = 'https://example.com'
const credentials = { email: 'ana@example.com', password: 'UnaClave123' }
const session = {
    user: { id: '1', email: credentials.email },
    token: 'session-token',
}
const newPassword = 'OtraClave456'
const key = 'k'.repeat(43)
const protectedItem = expect.objectContaining({
    requireAuthentication: true,
    keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
})
const request = jest.fn()
const save = jest.mocked(SecureStore.setItemAsync)
const read = jest.mocked(SecureStore.getItemAsync)
const remove = jest.mocked(SecureStore.deleteItemAsync)
const types = jest.mocked(LocalAuthentication.supportedAuthenticationTypesAsync)

beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(globalThis, 'fetch').mockImplementation(request)
    types.mockResolvedValue([
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
    ])
    jest.mocked(SecureStore.canUseBiometricAuthentication).mockReturnValue(true)
    read.mockResolvedValue(key)
    remove.mockResolvedValue(undefined)
    save.mockResolvedValue(undefined)
})
afterEach(() => {
    jest.restoreAllMocks()
})

it.each(['login', 'register'])(
    'stores a protected key separately from the %s session',
    async (action) => {
        request.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ ...session, recoveryKey: key }),
        })
        const result =
            action === 'login'
                ? await signIn(credentials, origin)
                : await registerAccount({ ...credentials, name: 'Ana' }, origin)
        expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({
            enableRecovery: true,
        })
        expect(result).toEqual(session)
        expect(save).toHaveBeenCalledWith(
            expect.any(String),
            key,
            protectedItem
        )
        expect(save).toHaveBeenCalledTimes(1)
    }
)

it('keeps the session if the keychain is unavailable and tells the user', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    request.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...session, recoveryKey: key }),
    })
    save.mockRejectedValueOnce(new Error('keychain failure'))
    await expect(signIn(credentials, origin)).resolves.toEqual(session)
    expect(alert).toHaveBeenCalledWith(
        'Recuperación con Face ID no activada',
        expect.any(String)
    )
})

it('requires a Face ID device and never sends credentials if the key is unavailable', async () => {
    const reset = () => recoverPassword(credentials.email, newPassword, origin)
    types.mockResolvedValueOnce([])
    await expect(reset()).rejects.toThrow('Face ID activo')
    expect(read).not.toHaveBeenCalled()
    read.mockResolvedValueOnce(null).mockRejectedValueOnce(
        new Error('cancelled')
    )
    await expect(reset()).rejects.toThrow('no tiene una clave')
    await expect(reset()).rejects.toThrow('No se pudo confirmar tu identidad')
    expect(request).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
})

it('uses the correct key per server and email and removes it only after a confirmed reset', async () => {
    request
        .mockResolvedValueOnce({
            ok: false,
            status: 503,
            json: async () => ({}),
        })
        .mockResolvedValueOnce({ ok: false, status: 401 })
        .mockResolvedValueOnce({ ok: false, status: 404 })
        .mockResolvedValueOnce({ ok: true, status: 204 })
    await expect(
        recoverPassword(credentials.email, newPassword, origin)
    ).rejects.toThrow('servidor')
    await expect(
        recoverPassword('otra@example.com', newPassword, origin)
    ).rejects.toThrow('caducó')
    await expect(
        recoverPassword(
            credentials.email,
            newPassword,
            'https://other.example.com'
        )
    ).rejects.toThrow('todavía no está disponible')
    expect(new Set(read.mock.calls.map(([name]) => name)).size).toBe(3)
    expect(remove).not.toHaveBeenCalled()
    await recoverPassword(' ANA@example.com ', newPassword, origin + '/')
    const name = read.mock.calls[0][0]
    expect(read).toHaveBeenLastCalledWith(name, protectedItem)
    expect(request).toHaveBeenLastCalledWith(
        origin + '/api/auth/recover',
        expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({
                email: credentials.email,
                newPassword,
                recoveryKey: key,
            }),
        })
    )
    expect(remove).toHaveBeenCalledWith(name, protectedItem)
})
