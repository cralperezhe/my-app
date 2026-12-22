import { Alert } from 'react-native'
import { act, render, screen, fireEvent } from '@testing-library/react-native'
import SettingsScreen from '../SettingsScreen'
import { defaults, loadPreferences, savePreferences } from '../preferences'
import { exportAccount } from '../account'
import * as SecureStore from 'expo-secure-store'

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }))
jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}))
jest.mock('expo-crypto', () => ({
    CryptoDigestAlgorithm: { SHA256: 'SHA256' },
    digestStringAsync: async (_: string, identity: string) => identity,
}))
const session = {
    token: 'secret-test-token',
    user: { name: 'Ana Torres', email: 'ana@example.com', id: 'abc' },
}
const props = {
    session,
    update: jest.fn(),
    faceID: true,
    setFaceID: jest.fn(),
    signOut: jest.fn(),
    onPrivacy: jest.fn(),
    onDeleted: jest.fn(),
    prefs: defaults,
}
const previous = process.env.EXPO_PUBLIC_API_URL
beforeEach(() => {
    jest.clearAllMocks()
    process.env.EXPO_PUBLIC_API_URL = 'https://example.com'
    jest.spyOn(Alert, 'alert').mockImplementation(() => {})
})
afterEach(() => {
    jest.restoreAllMocks()
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_URL
    else process.env.EXPO_PUBLIC_API_URL = previous
})
const press = (name: string) =>
    fireEvent.press(screen.getByRole('button', { name }))
const choose = async (label: string) =>
    act(async () => {
        jest.mocked(Alert.alert)
            .mock.calls.at(-1)?.[2]
            ?.find((b) => b.text === label)
            ?.onPress?.()
    })

it('renders the profile and initial switch values and edits preferences', async () => {
    await render(<SettingsScreen {...props} />)
    expect(screen.getByText('Ana Torres')).toBeVisible()
    expect(screen.getByText('A')).toBeVisible()
    expect(
        screen.getByRole('switch', { name: 'Recordar fecha de pago' })
    ).toBeChecked()
    expect(
        screen.getByRole('switch', { name: 'Recordar fecha de corte' })
    ).not.toBeChecked()
    await fireEvent.press(
        screen.getByRole('switch', { name: 'Ocultar montos al abrir' })
    )
    expect(props.update).toHaveBeenCalledWith({ hidden: true })
    await press('Avisar con')
    await choose('5 días antes')
    expect(props.update).toHaveBeenCalledWith({ days: 5 })
    await press('Moneda')
    await choose('USD')
    expect(props.update).toHaveBeenCalledWith({ currency: 'USD' })
    await press('Quincenas')
    await choose('1–14 y 15–fin')
    expect(props.update).toHaveBeenCalledWith({ split: 14 })
    await press('Aviso de privacidad')
    expect(props.onPrivacy).toHaveBeenCalled()
})

it('requires explicit confirmation for deletion and handles server errors', async () => {
    const fetch = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce({ ok: false, status: 500 } as Response)
        .mockResolvedValueOnce({ ok: true, status: 204 } as Response)
    await render(<SettingsScreen {...props} />)
    await press('Eliminar cuenta')
    await choose('Cancelar')
    expect(fetch).not.toHaveBeenCalled()
    await press('Eliminar cuenta')
    await choose('Eliminar cuenta')
    expect(props.onDeleted).not.toHaveBeenCalled()
    await press('Eliminar cuenta')
    await choose('Eliminar cuenta')
    expect(fetch).toHaveBeenCalledWith(
        'https://example.com/api/auth/me',
        expect.objectContaining({ method: 'DELETE' })
    )
    expect(props.onDeleted).toHaveBeenCalledTimes(1)
})

it('exports all pages without session credentials or deleted records', async () => {
    const fetch = jest.spyOn(globalThis, 'fetch')
    for (const page of [
        { changes: [{ recordId: 'a' }], nextCursor: 5, hasMore: true },
        {
            changes: [{ recordId: 'b' }, { deleted: true, recordId: 'c' }],
            hasMore: false,
        },
    ]) {
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => page,
        } as Response)
    }
    const result = await exportAccount(session, defaults)
    expect(JSON.parse(result).records).toEqual([
        { recordId: 'a' },
        { recordId: 'b' },
    ])
    expect(result).not.toContain(session.token)
    expect(fetch).toHaveBeenCalledTimes(2)
})

it('separates stored preferences by account', async () => {
    await savePreferences('abc', { ...defaults, hidden: true })
    const [key, data] = jest.mocked(SecureStore.setItemAsync).mock.calls[0]
    jest.mocked(SecureStore.getItemAsync).mockImplementation(async (name) =>
        name === key ? data : null
    )
    expect((await loadPreferences('abc')).hidden).toBe(true)
    expect((await loadPreferences('other')).hidden).toBe(false)
})

it('loads the same local account with or without a trailing slash', async () => {
    const cache = new Map<string, string>()
    jest.mocked(SecureStore.setItemAsync).mockImplementation(
        async (key, data) => {
            cache.set(key, data)
        }
    )
    jest.mocked(SecureStore.getItemAsync).mockImplementation(
        async (key) => cache.get(key) ?? null
    )
    await savePreferences('abc', { ...defaults, hidden: true })
    process.env.EXPO_PUBLIC_API_URL = 'https://example.com/'
    expect((await loadPreferences('abc')).hidden).toBe(true)
})
