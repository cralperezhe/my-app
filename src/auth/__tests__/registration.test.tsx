import { renderAccount } from './renderAccount'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { registerAccount } from '../authService'
import RegisterScreen from '../screens/RegisterScreen'
import { passwordStrength, validateRegistration } from '../validation'

const values = {
    name: 'Ana',
    email: 'ana@example.com',
    password: 'MiClave123',
    accepted: true,
}
const session = {
    token: 'test-session',
    user: { id: '1', email: values.email, name: values.name },
}

async function setup() {
    const props = {
        onLogin: jest.fn(),
        onLegal: jest.fn(),
        onAuthenticated: jest.fn(),
        register: jest.fn(),
    }
    await renderAccount(<RegisterScreen {...props} />)
    return props
}
const create = () => screen.getByRole('button', { name: 'Crear cuenta' })
const check = () => screen.getByRole('checkbox')
async function fill() {
    await fireEvent.changeText(
        screen.getByLabelText('¿Cómo te llamas?'),
        values.name
    )
    await fireEvent.changeText(
        screen.getByLabelText('Correo electrónico'),
        values.email
    )
    await fireEvent.changeText(
        screen.getByLabelText('Contraseña'),
        values.password
    )
}

it('rejects a blank name, invalid email, short password and missing consent', async () => {
    const props = await setup()
    await fireEvent.changeText(screen.getByLabelText('¿Cómo te llamas?'), '   ')
    await fireEvent.changeText(
        screen.getByLabelText('Correo electrónico'),
        'a@b.c'
    )
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'abc123')
    await fireEvent.press(create())
    expect(screen.getByText('Escribe tu nombre.')).toBeVisible()
    expect(
        screen.getByText('Escribe un correo electrónico válido.')
    ).toBeVisible()
    expect(screen.getByText('Usa al menos 10 caracteres.')).toBeVisible()
    expect(screen.getByText(/Acepta los términos/)).toBeVisible()
    expect(props.register).not.toHaveBeenCalled()
})

it('does not require optional strength suggestions to create the account', () => {
    expect(
        validateRegistration({ ...values, password: 'a'.repeat(10) })
    ).toEqual({})
    expect(
        validateRegistration({ ...values, password: 'a'.repeat(201) }).password
    ).toBeDefined()
    expect(passwordStrength('MiClave123').level).toBe(3)
    expect(passwordStrength('MiClave123!').level).toBe(4)
})

it('keeps opening legal links separate from consent', async () => {
    const props = await setup()
    await fill()
    expect(screen.getByText(/Seguridad buena/)).toBeVisible()
    await fireEvent.press(screen.getByText('Términos de uso'))
    await fireEvent.press(screen.getByText('Aviso de privacidad'))
    expect(props.onLegal.mock.calls).toEqual([['terms'], ['privacy']])
    expect(check()).not.toBeChecked()
    await fireEvent.press(create())
    expect(props.register).not.toHaveBeenCalled()
    await fireEvent.press(check())
    expect(check()).toBeChecked()
    expect(screen.queryByText(/Acepta los términos/)).toBeNull()
})

it('creates one account and opens the returned session directly', async () => {
    const props = await setup()
    let resolve!: (value: typeof session) => void
    props.register.mockImplementation(
        () =>
            new Promise((done) => {
                resolve = done
            })
    )
    await fill()
    await fireEvent.press(check())
    await fireEvent.press(create())
    expect(create()).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Inicia sesión' })).toBeDisabled()
    await fireEvent(screen.getByLabelText('Contraseña'), 'submitEditing')
    expect(props.register).toHaveBeenCalledTimes(1)
    expect(props.register).toHaveBeenCalledWith({
        name: values.name,
        email: values.email,
        password: values.password,
    })
    expect(props.onAuthenticated).not.toHaveBeenCalled()
    await act(async () => resolve(session))
    expect(props.onAuthenticated).toHaveBeenCalledWith(session)
    expect(screen.getByLabelText('Contraseña')).toHaveProp('value', '')
})

describe('registration failures', () => {
    afterEach(() => {
        jest.restoreAllMocks()
    })

    it.each([
        { status: 409, message: /Ya existe una cuenta con ese correo/ },
        {
            status: 503,
            message:
                /El servidor de Lumi no puede conectarse a la base de datos/,
        },
        { status: 500, message: /El servidor de Lumi tiene un problema/ },
        { status: null, message: /Revisa tu conexión a internet/ },
    ])(
        'explains the failure ($status) and keeps the form ready for retry',
        async ({ status, message }) => {
            jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
                if (status === null)
                    throw new TypeError('Network request failed')
                return {
                    ok: false,
                    status,
                    json: async () => ({ reason: 'dns' }),
                } as Response
            })
            const props = await setup()
            props.register.mockImplementationOnce((data) =>
                registerAccount(data, 'https://example.com')
            )
            await fill()
            await fireEvent.press(check())
            await fireEvent.press(create())
            expect(screen.getByRole('alert')).toHaveTextContent(message)
            expect(screen.getByLabelText('Correo electrónico')).toHaveProp(
                'value',
                values.email
            )
            expect(screen.getByLabelText('Contraseña')).toHaveProp(
                'value',
                values.password
            )
            expect(check()).toBeChecked()
            expect(create()).toBeEnabled()
            expect(props.onAuthenticated).not.toHaveBeenCalled()
        }
    )
})

it('keeps the form editable after an error and retries with the corrected address', async () => {
    const props = await setup()
    props.register
        .mockRejectedValueOnce(new Error('Correo en uso.'))
        .mockResolvedValueOnce(session)
    await fill()
    await fireEvent.press(check())
    await fireEvent.press(create())
    expect(screen.getByText('Correo en uso.')).toBeVisible()
    expect(props.onAuthenticated).not.toHaveBeenCalled()
    await fireEvent.changeText(
        screen.getByLabelText('Correo electrónico'),
        'ana2@example.com'
    )
    expect(screen.queryByText('Correo en uso.')).toBeNull()
    await fireEvent.press(create())
    expect(props.onAuthenticated).toHaveBeenCalledTimes(1)
})
