import {
    registerAccount,
    signIn,
    validateSession,
    revokeSession,
} from '../authService'
const credentials = { email: ' ANA@example.com ', password: ' secret ' }
const session = {
    token: 'test-token',
    user: { id: '1', email: 'ana@example.com' },
}
const mockFetch = jest.fn()
beforeEach(() => {
    globalThis.fetch = mockFetch
    mockFetch.mockReset()
})
afterEach(() => jest.useRealTimers())

it('checks an existing session and revokes it using the authorization header', async () => {
    mockFetch
        .mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => ({ user: session.user }),
        })
        .mockResolvedValueOnce({ ok: true, status: 204 })
    await expect(
        validateSession(session.token, 'https://example.com/')
    ).resolves.toEqual(session.user)
    await revokeSession(session.token, 'https://example.com')
    const headers = { Authorization: 'Bearer test-token' }
    expect(mockFetch).toHaveBeenNthCalledWith(
        1,
        'https://example.com/api/auth/me',
        expect.objectContaining({ method: 'GET', headers, body: undefined })
    )
    expect(mockFetch).toHaveBeenNthCalledWith(
        2,
        'https://example.com/api/auth/logout',
        expect.objectContaining({ method: 'POST', headers, body: undefined })
    )
})

it('distinguishes a revoked session from a server failure or malformed user', async () => {
    mockFetch
        .mockResolvedValueOnce({ ok: false, status: 401 })
        .mockResolvedValueOnce({ ok: false, status: 500 })
        .mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => ({ user: {} }),
        })
    const check = () => validateSession(session.token, 'https://example.com')
    await expect(check()).resolves.toBe(false)
    await expect(check()).rejects.toThrow('servidor de Lumi')
    await expect(check()).rejects.toThrow('verificar tu sesión')
})
it('normalizes email, preserves password, and returns a verified response', async () => {
    mockFetch.mockResolvedValue({ ok: true, json: async () => session })
    await expect(signIn(credentials, 'https://example.com/')).resolves.toEqual(
        session
    )
    expect(mockFetch).toHaveBeenCalledWith(
        'https://example.com/api/auth/login',
        expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({
                email: 'ana@example.com',
                password: ' secret ',
            }),
        })
    )
})
it.each([
    [401, 'Correo o contraseña incorrectos.'],
    [429, 'Demasiados intentos.'],
    [500, 'No pudimos iniciar sesión.'],
])('handles HTTP %s', async (status, message) => {
    mockFetch.mockResolvedValue({ ok: false, status })
    await expect(signIn(credentials, 'https://example.com')).rejects.toThrow(
        message as string
    )
})
it('reports a missing configuration without making a request', async () => {
    await expect(signIn(credentials, '')).rejects.toThrow(
        'aún no está disponible'
    )
    expect(mockFetch).not.toHaveBeenCalled()
})
it('rejects malformed sessions', async () => {
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ token: '' }) })
    await expect(signIn(credentials, 'https://example.com')).rejects.toThrow(
        'verificar tu sesión'
    )
})
it('handles a network failure', async () => {
    mockFetch.mockRejectedValue(new TypeError('Network request failed'))
    await expect(signIn(credentials, 'https://example.com')).rejects.toThrow(
        'Revisa tu conexión'
    )
})
it('aborts a request after 15 seconds', async () => {
    jest.useFakeTimers()
    mockFetch.mockImplementation(
        (_url, { signal }) =>
            new Promise((_resolve, reject) =>
                signal.addEventListener('abort', () =>
                    reject(new Error('aborted'))
                )
            )
    )
    const request = expect(
        signIn(credentials, 'https://example.com')
    ).rejects.toThrow('tardó demasiado')
    await jest.advanceTimersByTimeAsync(15000)
    await request
})

it('registers with the API and returns the session without another request', async () => {
    mockFetch.mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => session,
    })
    const account = { ...credentials, name: '  Ana   Torres  ', accepted: true }
    await expect(
        registerAccount(account, 'https://example.com/')
    ).resolves.toEqual(session)
    expect(mockFetch).toHaveBeenCalledTimes(1)
    const [url, options] = mockFetch.mock.calls[0]
    expect(url).toBe('https://example.com/api/auth/register')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({
        name: 'Ana Torres',
        email: 'ana@example.com',
        password: credentials.password,
    })
})
it.each([
    [403, 'deshabilitado'],
    [409, 'Ya existe una cuenta'],
    [429, 'Demasiados intentos'],
    [500, 'El servidor de Lumi tiene un problema'],
    [502, 'El servidor de Lumi tiene un problema'],
])('explains registration error %s', async (status, message) => {
    mockFetch.mockResolvedValue({ ok: false, status })
    await expect(
        registerAccount({ ...credentials, name: 'Ana' }, 'https://example.com')
    ).rejects.toThrow(String(message))
})

it('distinguishes a server DNS problem from a device connection failure', async () => {
    mockFetch
        .mockResolvedValueOnce({
            ok: false,
            status: 503,
            json: async () => ({
                reason: 'dns',
                error: 'Detalles internos del servidor',
            }),
        })
        .mockRejectedValueOnce(new TypeError('Network request failed'))
    const register = () =>
        registerAccount({ ...credentials, name: 'Ana' }, 'https://example.com')
    await expect(register()).rejects.toThrow(
        'El servidor de Lumi no puede conectarse a la base de datos.'
    )
    await expect(register()).rejects.toThrow('Revisa tu conexión a internet')
})

it('reports a server error if the gateway returns an HTML error page', async () => {
    mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => {
            throw new SyntaxError('Unexpected token <')
        },
    })
    await expect(
        registerAccount({ ...credentials, name: 'Ana' }, 'https://example.com')
    ).rejects.toThrow('El servidor de Lumi tiene un problema.')
})
