import * as SecureStore from 'expo-secure-store'
import { readSessionToken, writeSessionToken } from '../sessionStorage'

jest.mock('expo-crypto', () => ({
    CryptoDigestAlgorithm: { SHA256: 'SHA256' },
    digestStringAsync: async (_algorithm: string, url: string) => 'key-' + url,
}))
jest.mock('expo-secure-store', () => ({
    WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 6,
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}))

const previous = process.env.EXPO_PUBLIC_API_URL
beforeEach(() => {
    jest.clearAllMocks()
    process.env.EXPO_PUBLIC_API_URL = 'https://example.com/'
})
afterEach(() => {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_URL
    else process.env.EXPO_PUBLIC_API_URL = previous
})

it('stores only the token, locally on an iPhone with a passcode, separately per server', async () => {
    const keychain = {
        keychainService: 'lumi.session.v1',
        keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
    }
    await writeSessionToken('opaque-session')
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'key-https://example.com',
        'opaque-session',
        keychain
    )
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(
        'opaque-session'
    )
    await expect(readSessionToken()).resolves.toEqual({
        token: 'opaque-session',
        faceID: true,
    })
    expect(SecureStore.getItemAsync).toHaveBeenCalledWith(
        'key-https://example.com',
        keychain
    )
    process.env.EXPO_PUBLIC_API_URL = 'https://staging.example.com'
    await readSessionToken()
    expect(SecureStore.getItemAsync).toHaveBeenLastCalledWith(
        'key-https://staging.example.com',
        keychain
    )
})

it('processes logout after a pending write even if the write fails', async () => {
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(
        new Error('Keychain unavailable')
    )
    const saving = writeSessionToken('token')
    const clearing = writeSessionToken(null)
    await expect(saving).rejects.toThrow('Keychain unavailable')
    await clearing
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledTimes(1)
    expect(
        jest.mocked(SecureStore.deleteItemAsync).mock.invocationCallOrder[0]
    ).toBeGreaterThan(
        jest.mocked(SecureStore.setItemAsync).mock.invocationCallOrder[0]
    )
})
