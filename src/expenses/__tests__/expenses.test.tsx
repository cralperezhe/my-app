import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Alert } from 'react-native'
import ExpensesScreen from '../ExpensesScreen'
import { defaults } from '../../settings/preferences'
import { period, totals } from '../plan'

const initialPlan = {
    income: 1200000,
    amounts: [430000, 260000, 120000, 240000, 100000],
}
jest.mock('@expo/vector-icons', () => ({ Feather: () => null }))
afterEach(() => {
    jest.restoreAllMocks()
})
const press = (name: string | RegExp) =>
    fireEvent.press(screen.getByRole('button', { name }))

it('shows the current pay period including leap day', () => {
    expect(period(new Date(2024, 1, 14), 14)).toBe(
        'Quincena del 1 al 14 de febrero'
    )
    expect(period(new Date(2024, 1, 15), 14)).toBe(
        'Quincena del 15 al 29 de febrero'
    )
    expect(totals(initialPlan)).toEqual({
        assigned: 1150000,
        available: 50000,
        progress: 115 / 120,
    })
})

it('requires confirmation for an overrun and saves exact cents', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const save = jest.fn()
    await render(
        <ExpensesScreen
            prefs={{ ...defaults, plan: initialPlan }}
            save={save}
        />
    )
    await press('Editar plan')
    const field = screen.getByLabelText('Sueldo quincenal')
    await fireEvent.changeText(field, '100.999')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await fireEvent.changeText(field, '11200,25')
    await press('Guardar')
    expect(save).not.toHaveBeenCalled()
    expect(alert.mock.calls[0][1]).toContain('$299.75')
    await act(async () => {
        alert.mock.calls[0][2]
            ?.find((button) => button.text === 'Guardar')
            ?.onPress?.()
    })
    expect(save).toHaveBeenCalledWith({ ...initialPlan, income: 1120025 })
})
it('edits a saved section without changing other amounts', async () => {
    const save = jest.fn()
    await render(
        <ExpensesScreen
            prefs={{ ...defaults, plan: initialPlan }}
            save={save}
        />
    )
    await press(/^Comida/)
    await fireEvent.changeText(screen.getByLabelText('Comida'), '2000')
    await press('Guardar')
    expect(save).toHaveBeenCalledWith({
        ...initialPlan,
        amounts: [430000, 200000, 120000, 240000, 100000],
    })
})

const detailed = {
    ...initialPlan,
    subsections: { 1: [{ name: 'Mercado', amount: 120050 }] },
}
it('allocates cents inside the section without increasing the plan total', async () => {
    const save = jest.fn()
    await render(
        <ExpensesScreen
            prefs={{ ...defaults, plan: initialPlan }}
            save={save}
        />
    )
    await press(/^Comida/)
    await press('Añadir subsección')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await fireEvent.changeText(
        screen.getByLabelText('Nombre de subsección 1'),
        ' Mercado '
    )
    await fireEvent.changeText(
        screen.getByLabelText('Monto de subsección 1'),
        '1200,50'
    )
    expect(screen.getByText('Sin repartir · $1,399.50')).toBeVisible()
    await press('Guardar')
    expect(save).toHaveBeenCalledWith(detailed)
})
it('protects allocations in the main editor and retains them on salary changes', async () => {
    const save = jest.fn()
    await render(
        <ExpensesScreen prefs={{ ...defaults, plan: detailed }} save={save} />
    )
    await press('Editar plan')
    await fireEvent.changeText(screen.getByLabelText('Comida'), '1200')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await fireEvent.changeText(screen.getByLabelText('Comida'), '2600')
    await fireEvent.changeText(
        screen.getByLabelText('Sueldo quincenal'),
        '15000'
    )
    await press('Guardar')
    expect(save).toHaveBeenCalledWith({ ...detailed, income: 1500000 })
})
it('confirms removal and keeps the original section budget', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const save = jest.fn()
    await render(
        <ExpensesScreen prefs={{ ...defaults, plan: detailed }} save={save} />
    )
    await press(/^Comida/)
    await fireEvent.changeText(
        screen.getByLabelText('Monto de subsección 1'),
        '3000'
    )
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await press('Eliminar Mercado')
    expect(screen.getByDisplayValue('Mercado')).toBeVisible()
    await act(async () => {
        alert.mock.calls[0][2]?.find((b) => b.text === 'Eliminar')?.onPress?.()
    })
    await press('Guardar')
    expect(save).toHaveBeenCalledWith(initialPlan)
})
it('conceals personal subsection names when amounts are hidden', async () => {
    await render(
        <ExpensesScreen
            prefs={{ ...defaults, hidden: true, plan: detailed }}
            save={jest.fn()}
        />
    )
    expect(screen.queryByText('Mercado')).toBeNull()
    expect(screen.queryByLabelText(/Mercado/)).toBeNull()
})

it('never saves sample income or expenses for a new user', async () => {
    const save = jest.fn()
    await render(<ExpensesScreen prefs={defaults} save={save} />)
    await press('Editar plan')
    await fireEvent.changeText(
        screen.getByLabelText('Sueldo quincenal'),
        '12000'
    )
    await press('Guardar')
    expect(save).toHaveBeenCalledWith({
        income: 1200000,
        amounts: [0, 0, 0, 0, 0],
    })
})
