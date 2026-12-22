import { useState } from 'react'
import { Alert, Modal, Pressable, Text, TextInput, View } from 'react-native'
import AuthLayout from '../auth/components/AuthLayout'
import { AuthButton } from '../auth/components/AuthControls'
import { authColors as c } from '../auth/theme'
import { cents, moneyFormatter } from '../expenses/plan'
import {
    balance,
    categories,
    colors,
    type Bank,
    type Card,
    type Category,
} from './ledger'
import { s } from './styles'

function Field({
    label,
    value,
    change,
    kind = 'decimal-pad',
}: {
    label: string
    value: string
    change: (text: string) => void
    kind?: 'decimal-pad' | 'number-pad' | 'default'
}) {
    const [focus, setFocus] = useState(false)
    return (
        <View style={{ gap: 6 }}>
            <Text style={s.text}>{label}</Text>
            <TextInput
                accessibilityLabel={label}
                style={[s.input, focus && { borderColor: c.primary }]}
                value={value}
                keyboardType={kind}
                selectTextOnFocus={kind !== 'default'}
                maxLength={kind === 'default' ? 2000 : undefined}
                onChangeText={change}
                onFocus={() => setFocus(true)}
                onBlur={() => setFocus(false)}
            />
        </View>
    )
}
export type Mode = 'config' | 'Compra' | 'Pago'
type Props = {
    bank: Bank
    card?: Card
    mode: Mode
    currency: string
    save: (next: Card) => Promise<void>
    close: () => void
}
export default function CardEditor({
    bank,
    card,
    mode,
    currency,
    save,
    close,
}: Props) {
    const format = moneyFormatter(currency)
    const config = mode === 'config' || !card
    const [opening, setOpening] = useState(
        card ? (card.opening / 100).toFixed(2) : '0.00'
    )
    const [limit, setLimit] = useState(
        card ? (card.limit / 100).toFixed(2) : ''
    )
    const [cutoff, setCutoff] = useState(String(card?.cutoff ?? ''))
    const [payment, setPayment] = useState(String(card?.payment ?? ''))
    const [amount, setAmount] = useState('')
    const [note, setNote] = useState('')
    const [category, setCategory] = useState<Category>('Compras')
    const [type, setType] = useState(mode)
    const [busy, setBusy] = useState(false)
    const [dirty, setDirty] = useState(false)
    function track(change: (text: string) => void) {
        return (text: string) => {
            setDirty(true)
            change(text)
        }
    }
    function cancel() {
        if (busy) return
        if (!dirty) return close()
        Alert.alert(
            '¿Descartar cambios?',
            'Los datos sin guardar se perderán.',
            [
                { text: 'Seguir editando', style: 'cancel' },
                { text: 'Descartar', style: 'destructive', onPress: close },
            ]
        )
    }
    const start = cents(opening),
        max = cents(limit),
        value = cents(amount)
    const day = (v: string) => /^(0?[1-9]|[12]\d|3[01])$/.test(v)
    const valid = config
        ? start !== null &&
          max !== null &&
          max > 0 &&
          day(cutoff) &&
          day(payment)
        : value !== null && value > 0
    const entries = card?.entries ?? []
    const draft: Card = {
        opening: start ?? 0,
        limit: max ?? 0,
        cutoff: Number(cutoff),
        payment: Number(payment),
        entries: config
            ? entries
            : [
                  {
                      date: Date.now(),
                      amount: value ?? 0,
                      category: type === 'Pago' ? 'Pago' : category,
                      note: note.trim(),
                  },
                  ...entries,
              ],
    }
    const next = balance(draft)
    async function commit() {
        setBusy(true)
        try {
            await save(draft)
            close()
        } catch {
            setBusy(false)
            Alert.alert(
                'No se pudo guardar',
                'Revisa el espacio disponible y vuelve a intentarlo.'
            )
        }
    }
    function submit() {
        if (!valid || busy || next < 0) return
        if (next > draft.limit && (config || type === 'Compra')) {
            Alert.alert(
                '¿Guardar de todos modos?',
                'Superas el límite por ' + format(next - draft.limit) + '.',
                [
                    { text: 'Revisar', style: 'cancel' },
                    { text: 'Guardar', onPress: commit },
                ]
            )
        } else void commit()
    }
    return (
        <Modal
            visible
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={cancel}
        >
            <AuthLayout>
                <View
                    style={{ gap: 16, paddingBottom: 24 }}
                    pointerEvents={busy ? 'none' : 'auto'}
                >
                    <Text style={s.heading} accessibilityRole="header">
                        {config ? 'Configurar ' : 'Nuevo movimiento · '}
                        {bank}
                    </Text>
                    <Text style={s.meta}>
                        Montos en {currency}
                        {config
                            ? ' · No ingreses el número de tu tarjeta.'
                            : ''}
                    </Text>
                    {config ? (
                        <>
                            <Field
                                label="Saldo inicial"
                                value={opening}
                                change={track(setOpening)}
                            />
                            <Text style={s.meta}>
                                El saldo inicial excluye los movimientos
                                registrados en Lumi.
                            </Text>
                            <Field
                                label="Límite de crédito"
                                value={limit}
                                change={track(setLimit)}
                            />
                            <Field
                                label="Día de corte"
                                value={cutoff}
                                change={track(setCutoff)}
                                kind="number-pad"
                            />
                            <Field
                                label="Día de pago"
                                value={payment}
                                change={track(setPayment)}
                                kind="number-pad"
                            />
                            <Text style={s.meta}>
                                Elige días del 1 al 31. En meses cortos se usa
                                el último día disponible.
                            </Text>
                        </>
                    ) : (
                        <>
                            <View style={s.row}>
                                {(['Compra', 'Pago'] as const).map((option) => (
                                    <Pressable
                                        key={option}
                                        accessibilityRole="button"
                                        accessibilityState={{
                                            selected: type === option,
                                        }}
                                        onPress={() => {
                                            setType(option)
                                            setDirty(true)
                                        }}
                                        style={[
                                            s.touch,
                                            s.chip,
                                            s.grow,
                                            type === option && s.selected,
                                        ]}
                                    >
                                        <Text style={s.link}>{option}</Text>
                                    </Pressable>
                                ))}
                            </View>
                            <Field
                                label="Monto"
                                value={amount}
                                change={track(setAmount)}
                            />
                            <Field
                                label="Descripción opcional"
                                value={note}
                                change={track(setNote)}
                                kind="default"
                            />
                            {type === 'Compra' && (
                                <>
                                    <Text style={s.text}>Categoría</Text>
                                    <View style={s.row}>
                                        {categories.map((cat) => (
                                            <Pressable
                                                key={cat}
                                                accessibilityRole="button"
                                                accessibilityState={{
                                                    selected: category === cat,
                                                }}
                                                style={[
                                                    s.touch,
                                                    s.chip,
                                                    s.row,
                                                    category === cat &&
                                                        s.selected,
                                                ]}
                                                onPress={() => {
                                                    setCategory(cat)
                                                    setDirty(true)
                                                }}
                                            >
                                                <View
                                                    style={[
                                                        s.dot,
                                                        {
                                                            backgroundColor:
                                                                colors[cat],
                                                        },
                                                    ]}
                                                />
                                                <Text style={s.text}>
                                                    {cat}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </View>
                                </>
                            )}
                        </>
                    )}
                    {!valid && dirty && (
                        <Text style={s.meta}>
                            {config
                                ? 'Revisa las fechas, el saldo y el límite mayor que cero.'
                                : 'Escribe un monto positivo con hasta dos decimales.'}
                        </Text>
                    )}
                    {valid &&
                        (next < 0 ? (
                            <Text style={s.error}>
                                ⚠ Los pagos superan la deuda.
                            </Text>
                        ) : (
                            <Text
                                accessibilityLiveRegion="polite"
                                style={s.heading}
                            >
                                Saldo resultante · {format(next)}
                            </Text>
                        ))}
                    <AuthButton
                        label="Guardar"
                        onPress={submit}
                        loading={busy}
                        disabled={!valid || next < 0}
                    />
                    <AuthButton
                        label="Cancelar"
                        variant="secondary"
                        disabled={busy}
                        onPress={cancel}
                    />
                </View>
            </AuthLayout>
        </Modal>
    )
}
