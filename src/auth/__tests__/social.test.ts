import { socialLogin } from '../social'
import { signInAsync } from 'expo-apple-authentication'
jest.mock('expo-apple-authentication', () => ({
    isAvailableAsync: async () => true,
    signInAsync: jest.fn(),
    AppleAuthenticationScope: { EMAIL: 1, FULL_NAME: 2 },
}))
jest.mock('expo-crypto', () => ({
    randomUUID: () => 'nonce',
    CryptoDigestAlgorithm: { SHA256: 'SHA256' },
    digestStringAsync: async () => 'digest',
}))
const old = process.env.EXPO_PUBLIC_API_URL
beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'https://example.com'
})
afterEach(() => {
    jest.restoreAllMocks()
    if (old) process.env.EXPO_PUBLIC_API_URL = old
    else delete process.env.EXPO_PUBLIC_API_URL
})
it('exchanges Apple identity for a Lumi session', async () => {
    jest.mocked(signInAsync).mockResolvedValueOnce({
        identityToken: 'identity',
        fullName: { givenName: 'Ana' },
    } as Awaited<ReturnType<typeof signInAsync>>)
    const session = {
        token: 'session',
        user: { email: 'a@example.com', id: '1' },
    }
    const send = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce({
            ok: true,
            json: async () => session,
        } as Response)
    expect(await socialLogin('Apple')).toEqual(session)
    expect(signInAsync).toHaveBeenCalledWith(
        expect.objectContaining({ nonce: 'digest' })
    )
    expect(send).toHaveBeenCalledWith(
        'https://example.com/api/auth/apple',
        expect.objectContaining({ method: 'POST' })
    )
    expect(JSON.parse(String(send.mock.calls[0][1]?.body))).toEqual({
        nonce: 'nonce',
        identityToken: 'identity',
        name: 'Ana',
    })
})
it('does not create a session when the user cancels Apple login', async () => {
    jest.mocked(signInAsync).mockRejectedValueOnce({
        code: 'ERR_REQUEST_CANCELED',
    })
    const send = jest.spyOn(globalThis, 'fetch')
    expect(await socialLogin('Apple')).toBeNull()
    expect(send).not.toHaveBeenCalled()
})
