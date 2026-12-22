import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Alert } from 'react-native'
import CardsScreen from '../CardsScreen'
import {
    balance,
    breakdown,
    nextDate,
    reminderDates,
    type Card,
} from '../ledger'
import { defaults } from '../../settings/preferences'
import { syncReminders } from '../reminders'
import * as notifications from 'expo-notifications'
jest.mock('@expo/vector-icons', () => ({ Feather: () => null }))
jest.mock('expo-notifications', () => ({
    getAllScheduledNotificationsAsync: jest.fn(async () => [
        { identifier: 'unrelated' },
        { identifier: 'lumi-card-old' },
    ]),
    cancelScheduledNotificationAsync: jest.fn(),
    scheduleNotificationAsync: jest.fn(),
    getPermissionsAsync: jest.fn(async () => ({ granted: true })),
    SchedulableTriggerInputTypes: { DATE: 'date' },
}))
const card: Card = {
    opening: 30000,
    limit: 50000,
    payment: 12,
    cutoff: 31,
    entries: [],
}
const press = (name: string | RegExp) =>
    fireEvent.press(screen.getByRole('button', { name }))
const fill = (label: string, value: string) =>
    fireEvent.changeText(screen.getByLabelText(label), value)
afterEach(() => {
    jest.restoreAllMocks()
    jest.clearAllMocks()
})

it('configures only the selected bank with valid monthly dates', async () => {
    const save = jest.fn()
    await render(<CardsScreen prefs={defaults} save={save} />)
    await press(/^Nu,/)
    await press('Configurar Nu')
    await fill('Saldo inicial', '300')
    await fill('Límite de crédito', '500')
    await fill('Día de pago', '12')
    await fill('Día de corte', '32')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await fill('Día de corte', '31')
    await press('Guardar')
    expect(save).toHaveBeenCalledWith({ Nu: card })
})
it('confirms an over-limit purchase, updates debt and excludes payments from the chart', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const save = jest.fn()
    await render(
        <CardsScreen
            prefs={{ ...defaults, cards: { BBVA: card } }}
            save={save}
        />
    )
    await press('Registrar movimiento')
    await fill('Monto', '200,01')
    await press('Comida')
    await press('Guardar')
    expect(save).not.toHaveBeenCalled()
    await act(async () => {
        await alert.mock.calls[0][2]
            ?.find((b) => b.text === 'Guardar')
            ?.onPress?.()
    })
    const saved: Card = save.mock.calls[0][0].BBVA
    expect(balance(saved)).toBe(50001)
    const paid: Card = {
        ...saved,
        entries: [
            ...saved.entries,
            { category: 'Pago', amount: 10000, note: '', date: 0 },
        ],
    }
    expect(balance(paid)).toBe(40001)
    expect(breakdown(paid.entries)).toEqual({
        total: 20001,
        rows: [{ category: 'Comida', ratio: 1, amount: 20001 }],
    })
})
it('hides balances and descriptions and rejects payments above debt', async () => {
    const prefs = {
        ...defaults,
        hidden: true,
        cards: {
            BBVA: {
                ...card,
                entries: [
                    {
                        category: 'Ocio' as const,
                        amount: 100,
                        note: 'Cine',
                        date: 1,
                    },
                ],
            },
        },
    }
    await render(<CardsScreen prefs={prefs} save={jest.fn()} />)
    expect(screen.queryByText('Cine')).toBeNull()
    expect(screen.queryAllByLabelText(/\$[0-9]/)).toHaveLength(0)
    await press('Mostrar montos')
    expect(screen.getByText('Cine')).toBeVisible()
    await press('Registrar movimiento')
    await press('Pago')
    await fill('Monto', '301.01')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
})
it('clamps short months and schedules only future alerts across year boundaries', () => {
    expect(nextDate(31, new Date(2024, 1, 4))).toEqual(new Date(2024, 1, 29, 9))
    const dates = reminderDates(1, 3, new Date(2025, 11, 4))
    expect(dates[0]).toEqual(new Date(2025, 11, 29, 9))
    expect(new Set(dates.map((d) => d.getTime())).size).toBe(12)
})
it('schedules 48 private alerts at most and leaves other notifications alone', async () => {
    await syncReminders(
        { ...defaults, cutoff: true, cards: { BBVA: card, Nu: card } },
        true
    )
    expect(
        notifications.cancelScheduledNotificationAsync
    ).toHaveBeenCalledTimes(1)
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
        'lumi-card-old'
    )
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(48)
    for (const [item] of jest.mocked(notifications.scheduleNotificationAsync)
        .mock.calls)
        expect(item.content.body).not.toMatch(/BBVA|Nu|\$/)
})

it('cancels only Lumi card reminders on sign out without requesting permission', async () => {
    await syncReminders()
    expect(
        notifications.cancelScheduledNotificationAsync
    ).toHaveBeenCalledTimes(1)
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
        'lumi-card-old'
    )
    expect(notifications.getPermissionsAsync).not.toHaveBeenCalled()
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
})

it('records a payment and requires confirmation to undo it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const save = jest.fn()
    const view = await render(
        <CardsScreen
            prefs={{ ...defaults, cards: { BBVA: card } }}
            save={save}
        />
    )
    await press('Registrar movimiento')
    await press('Pago')
    await fill('Monto', '120')
    await press('Guardar')
    const cards = save.mock.calls[0][0]
    expect(balance(cards.BBVA)).toBe(18000)
    await view.rerender(
        <CardsScreen prefs={{ ...defaults, cards }} save={save} />
    )
    await press(/^Eliminar Pago/)
    expect(save).toHaveBeenCalledTimes(1)
    await act(async () => {
        await alert.mock.calls[0][2]
            ?.find((b) => b.text === 'Eliminar')
            ?.onPress?.()
    })
    expect(save).toHaveBeenLastCalledWith({ BBVA: card })
})
