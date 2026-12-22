import { useToday } from '../utils/useToday'
import { useState } from 'react'
import { Alert, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import AuthLayout from '../auth/components/AuthLayout'
import { AuthButton } from '../auth/components/AuthControls'
import { authColors as c } from '../auth/theme'
import GlassSurface from '../lumi/components/GlassSurface'
import type { Preferences } from '../settings/preferences'
import { moneyFormatter } from '../expenses/plan'
import {
    balance,
    banks,
    breakdown,
    colors,
    nextDate,
    type Bank,
    type Card,
    type Cards,
} from './ledger'
import CardEditor, { type Mode } from './CardEditor'
import { s } from './styles'

const palette = {
    BBVA: ['#104580', '#082448'],
    Nu: ['#8422C8', '#500D7F'],
} as const
const dateLabel = (date: Date) =>
    date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
type Props = {
    onEditing?: (editing: boolean) => void
    prefs: Preferences
    save: (cards: Cards) => Promise<void>
}
export default function CardsScreen({ prefs, save, onEditing }: Props) {
    const cards = prefs.cards ?? {}
    const [bank, select] = useState<Bank>(
        cards.Nu && !cards.BBVA ? 'Nu' : 'BBVA'
    )
    const [mode, setMode] = useState<Mode | null>(null)
    function edit(next: Mode | null) {
        onEditing?.(next !== null)
        setMode(next)
    }
    const [shown, reveal] = useState(false)
    const [count, setCount] = useState(10)
    const [busy, setBusy] = useState(false)
    const hidden = prefs.hidden && !shown
    const format = moneyFormatter(prefs.currency)
    const show = (value: number) => (hidden ? '••••' : format(value))
    const card = cards[bank]
    const due = card ? balance(card) : 0
    const debt = banks.reduce(
        (sum, b) => sum + (cards[b] ? balance(cards[b]) : 0),
        0
    )
    const { total, rows } = breakdown(hidden ? [] : (card?.entries ?? []))
    const { fontScale, width } = useWindowDimensions()
    const stacked = fontScale > 1.16 || width < 370
    const now = useToday()
    function update(next: Card) {
        return save({ ...cards, [bank]: next })
    }
    function remove(index: number) {
        if (!card) return
        const next = {
            ...card,
            entries: card.entries.filter((_, i) => i !== index),
        }
        if (balance(next) < 0)
            return Alert.alert(
                'Revisa tus pagos',
                'Eliminar esta compra dejaría un saldo negativo. Revisa los pagos registrados.'
            )
        Alert.alert(
            '¿Eliminar movimiento?',
            'El saldo de ' +
                bank +
                ' quedará en ' +
                format(balance(next)) +
                '.',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        setBusy(true)
                        try {
                            await update(next)
                        } catch {
                            Alert.alert('No se pudo eliminar el movimiento')
                        } finally {
                            setBusy(false)
                        }
                    },
                },
            ]
        )
    }
    return (
        <AuthLayout>
            <View style={s.page} pointerEvents={busy ? 'none' : 'auto'}>
                <View style={s.row}>
                    <Text accessibilityRole="header" style={[s.title, s.grow]}>
                        Tarjetas
                    </Text>
                    {prefs.hidden && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                                hidden ? 'Mostrar montos' : 'Ocultar montos'
                            }
                            onPress={() => reveal(!shown)}
                        >
                            <GlassSurface interactive style={s.icon}>
                                <Feather
                                    name={hidden ? 'eye' : 'eye-off'}
                                    size={21}
                                    color={c.primary}
                                />
                            </GlassSurface>
                        </Pressable>
                    )}
                </View>
                <View>
                    <Text style={s.meta}>Deuda total · {prefs.currency}</Text>
                    <Text style={[s.money, s.title]}>{show(debt)}</Text>
                </View>
                <View style={stacked ? { gap: 10 } : s.row}>
                    {banks.map((b) => {
                        const item = cards[b]
                        return (
                            <Pressable
                                key={b}
                                accessibilityRole="button"
                                accessibilityState={{ selected: b === bank }}
                                accessibilityLabel={
                                    b +
                                    ', ' +
                                    (item
                                        ? show(balance(item))
                                        : 'Sin configurar')
                                }
                                onPress={() => {
                                    select(b)
                                    setCount(10)
                                }}
                                style={stacked ? undefined : { flex: 1 }}
                            >
                                <LinearGradient
                                    colors={palette[b]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={s.card}
                                >
                                    <View style={s.row}>
                                        <Text
                                            style={[s.heading, s.white, s.grow]}
                                        >
                                            {b}
                                        </Text>
                                        <Feather
                                            name={
                                                bank === b
                                                    ? 'check-circle'
                                                    : 'credit-card'
                                            }
                                            size={19}
                                            color="white"
                                        />
                                    </View>
                                    <Text style={[s.money, s.white]}>
                                        {item
                                            ? show(balance(item))
                                            : 'Configurar'}
                                    </Text>
                                </LinearGradient>
                            </Pressable>
                        )
                    })}
                </View>
                {hidden ? (
                    <Text style={s.meta}>
                        Muestra los montos para consultar o editar tus tarjetas.
                    </Text>
                ) : !card ? (
                    <View style={s.panel}>
                        <Text style={s.heading}>Tu tarjeta {bank}</Text>
                        <Text style={s.text}>
                            Ingresa el saldo, el límite y las fechas de tu
                            estado de cuenta. Registra compras y pagos
                            manualmente.
                        </Text>
                        <AuthButton
                            label={'Configurar ' + bank}
                            onPress={() => edit('config')}
                        />
                    </View>
                ) : (
                    <>
                        <View style={s.panel}>
                            <View style={s.row}>
                                <Text style={[s.heading, s.grow]}>{bank}</Text>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={'Editar ' + bank}
                                    onPress={() => edit('config')}
                                    style={s.touch}
                                >
                                    <Text style={s.link}>Editar</Text>
                                </Pressable>
                            </View>
                            <View style={s.row}>
                                <Text style={[s.meta, s.grow]}>
                                    Límite de crédito
                                </Text>
                                <Text style={s.money}>
                                    {format(card.limit)}
                                </Text>
                            </View>
                            <View style={s.track}>
                                <View
                                    style={{
                                        width: `${Math.min(100, (due / card.limit) * 100)}%`,
                                        backgroundColor:
                                            due > card.limit
                                                ? c.error
                                                : palette[bank][0],
                                    }}
                                />
                            </View>
                            <Text
                                style={[
                                    s.money,
                                    {
                                        color:
                                            due > card.limit
                                                ? c.error
                                                : '#12805C',
                                    },
                                ]}
                            >
                                {due > card.limit
                                    ? '⚠ Exceso · '
                                    : 'Disponible · '}
                                {format(Math.abs(card.limit - due))}
                            </Text>
                            <View style={[s.row, s.separator]}>
                                {(['cutoff', 'payment'] as const).map((key) => (
                                    <View key={key} style={s.grow}>
                                        <Text style={s.meta}>
                                            {key === 'cutoff'
                                                ? 'Próximo corte'
                                                : 'Próximo pago'}
                                        </Text>
                                        <Text style={s.money}>
                                            {dateLabel(
                                                nextDate(card[key], now)
                                            )}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                        <AuthButton
                            label="Registrar movimiento"
                            onPress={() => edit('Compra')}
                        />
                        <Text accessibilityRole="header" style={s.heading}>
                            Gasto por categoría
                        </Text>
                        <View style={s.panel}>
                            {!rows.length ? (
                                <Text style={s.meta}>
                                    Aquí verás cómo se distribuyen tus compras
                                    al registrarlas.
                                </Text>
                            ) : (
                                <>
                                    <Text style={s.meta}>
                                        Compras registradas · {format(total)}
                                    </Text>
                                    <View style={[s.track, { height: 16 }]}>
                                        {rows.map((row) => (
                                            <View
                                                key={row.category}
                                                style={{
                                                    flex: row.ratio,
                                                    backgroundColor:
                                                        colors[row.category],
                                                }}
                                            />
                                        ))}
                                    </View>
                                    {rows.map((row) => (
                                        <View
                                            accessible
                                            key={row.category}
                                            style={s.row}
                                        >
                                            <View
                                                style={[
                                                    s.dot,
                                                    {
                                                        backgroundColor:
                                                            colors[
                                                                row.category
                                                            ],
                                                    },
                                                ]}
                                            />
                                            <Text style={[s.text, s.grow]}>
                                                {row.category}
                                            </Text>
                                            <Text style={s.meta}>
                                                {Math.round(row.ratio * 100)}%
                                            </Text>
                                            <Text style={s.money}>
                                                {format(row.amount)}
                                            </Text>
                                        </View>
                                    ))}
                                </>
                            )}
                        </View>
                        <Text accessibilityRole="header" style={s.heading}>
                            Movimientos
                        </Text>
                        <View style={s.panel}>
                            {card.entries.slice(0, count).map((entry, i) => (
                                <View
                                    key={i}
                                    style={[s.row, i > 0 && s.separator]}
                                >
                                    <View style={{ flex: 1, minWidth: 100 }}>
                                        <Text style={s.text}>
                                            {entry.note || entry.category}
                                        </Text>
                                        <Text style={s.meta}>
                                            {entry.category} ·{' '}
                                            {dateLabel(new Date(entry.date))}
                                        </Text>
                                    </View>
                                    <Text style={s.money}>
                                        {entry.category === 'Pago' ? '−' : '+'}
                                        {format(entry.amount)}
                                    </Text>
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={
                                            'Eliminar ' +
                                            (entry.note || entry.category) +
                                            ' de ' +
                                            format(entry.amount)
                                        }
                                        onPress={() => remove(i)}
                                        style={s.icon}
                                    >
                                        <Feather
                                            name="trash-2"
                                            size={18}
                                            color={c.muted}
                                        />
                                    </Pressable>
                                </View>
                            ))}
                            {count < card.entries.length && (
                                <Pressable
                                    accessibilityRole="button"
                                    style={s.touch}
                                    onPress={() => setCount(count + 10)}
                                >
                                    <Text style={s.link}>Ver más</Text>
                                </Pressable>
                            )}
                            <View style={[s.row, s.separator]}>
                                <Text style={[s.meta, s.grow]}>
                                    Saldo inicial
                                </Text>
                                <Text style={s.money}>
                                    {format(card.opening)}
                                </Text>
                            </View>
                        </View>
                    </>
                )}
                {mode && (
                    <CardEditor
                        bank={bank}
                        mode={mode}
                        card={card}
                        currency={prefs.currency}
                        save={update}
                        close={() => edit(null)}
                    />
                )}
            </View>
        </AuthLayout>
    )
}
