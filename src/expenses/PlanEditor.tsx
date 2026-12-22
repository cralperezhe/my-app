import SubsectionRow, { type Row } from './SubsectionRow'
import { useRef, useState } from 'react'
import { Alert, Modal, StyleSheet, Text, TextInput, View } from 'react-native'
import { AuthButton } from '../auth/components/AuthControls'
import AuthLayout from '../auth/components/AuthLayout'
import { authColors as c } from '../auth/theme'
import {
    allocated,
    type Subsection,
    cents,
    sections,
    totals,
    moneyFormatter,
    type Plan,
} from './plan'

type Props = {
    example: boolean
    plan: Plan
    index: number
    currency: string
    save: (plan: Plan) => Promise<void>
    close: () => void
}

export default function PlanEditor({
    example,
    plan,
    index,
    currency,
    save,
    close,
}: Props) {
    const labels = [
        'Sueldo quincenal',
        ...sections.map((section) => section.name),
    ]
    const original = [plan.income, ...plan.amounts].map((value) =>
        (value / 100).toFixed(2)
    )
    const [fields, setFields] = useState(original)
    const [focused, setFocused] = useState<number | null>(null)
    const [busy, setBusy] = useState(false)
    const values = fields.map(cents)
    const existing = plan.subsections?.[index] ?? []
    const [rows, setRows] = useState<Row[]>(() =>
        existing.map(({ name, amount }, id) => ({
            id,
            name,
            amount: (amount / 100).toFixed(2),
        }))
    )
    const nextId = useRef(rows.length)
    const items: Subsection[] = []
    for (const row of rows) {
        const amount = cents(row.amount)
        if (row.name.trim() && amount !== null)
            items.push({ name: row.name.trim(), amount })
    }
    const complete = items.length === rows.length
    const subsections = { ...plan.subsections }
    if (index >= 0) {
        if (items.length) subsections[index] = items
        else delete subsections[index]
    }
    const remaining = values
        .slice(1)
        .map((amount, i) =>
            amount === null ? null : amount - allocated(subsections[i])
        )
    const draft =
        complete && values.every((value) => value !== null)
            ? {
                  income: values[0],
                  amounts: values.slice(1),
                  ...(Object.keys(subsections).length ? { subsections } : {}),
              }
            : null
    const valid =
        !!draft && remaining.every((value) => value !== null && value >= 0)
    const unchanged =
        rows.length === existing.length &&
        rows.every(
            (row, i) =>
                row.name === existing[i].name &&
                cents(row.amount) === existing[i].amount
        )
    const summary = draft ? totals(draft) : null
    const format = moneyFormatter(currency)
    function cancel() {
        if (busy) return
        if (unchanged && fields.every((field, i) => field === original[i]))
            return close()
        Alert.alert('¿Descartar cambios?', 'Tu plan guardado seguirá igual.', [
            { text: 'Seguir editando', style: 'cancel' },
            { text: 'Descartar', style: 'destructive', onPress: close },
        ])
    }
    async function commit(next: Plan) {
        setBusy(true)
        try {
            await save(next)
            close()
        } catch {
            setBusy(false)
            Alert.alert(
                'No se pudo guardar',
                'Tus cambios siguen aquí. Inténtalo de nuevo.'
            )
        }
    }
    function submit() {
        if (!valid || !draft || !summary || busy) return
        if (summary.available >= 0) return void commit(draft)
        Alert.alert(
            '¿Guardar el plan?',
            'Te pasas por ' + format(-summary.available) + ' esta quincena.',
            [
                { text: 'Revisar', style: 'cancel' },
                { text: 'Guardar', onPress: () => commit(draft) },
            ]
        )
    }
    return (
        <Modal
            visible
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={cancel}
        >
            <AuthLayout>
                <Text accessibilityRole="header" style={s.title}>
                    {index < 0 ? 'Editar plan' : sections[index].name}
                </Text>
                <Text style={s.help}>
                    Montos en {currency}. Este plan se repite cada quincena.
                </Text>
                {example && (
                    <Text style={s.help}>
                        Al guardar se conservarán los montos de ejemplo que no
                        edites.
                    </Text>
                )}
                {labels.map((label, i) =>
                    index >= 0 && i !== index + 1 ? null : (
                        <View key={label} style={s.field}>
                            <Text style={s.label}>{label}</Text>
                            <TextInput
                                accessibilityLabel={label}
                                keyboardType="decimal-pad"
                                selectTextOnFocus
                                editable={!busy}
                                value={fields[i]}
                                onChangeText={(text) =>
                                    setFields((previous) =>
                                        previous.map((v, j) =>
                                            j === i ? text : v
                                        )
                                    )
                                }
                                onFocus={() => setFocused(i)}
                                onBlur={() => setFocused(null)}
                                style={[s.input, focused === i && s.active]}
                            />
                            {values[i] === null && (
                                <Text accessibilityRole="alert" style={s.error}>
                                    Escribe un monto de 0 a 9,999,999,999.99 sin
                                    separadores de miles.
                                </Text>
                            )}
                            {i > 0 &&
                                complete &&
                                (remaining[i - 1] ?? 0) < 0 && (
                                    <Text
                                        accessibilityRole="alert"
                                        style={s.error}
                                    >
                                        ⚠ Las subsecciones superan el
                                        presupuesto por{' '}
                                        {format(
                                            Math.abs(remaining[i - 1] ?? 0)
                                        )}
                                        . Ajusta el monto de {label} o su
                                        desglose.
                                    </Text>
                                )}
                        </View>
                    )
                )}
                {index >= 0 && (
                    <View>
                        <Text accessibilityRole="header" style={s.assigned}>
                            Subsecciones
                        </Text>
                        <Text style={s.help}>
                            Reparte el presupuesto de {sections[index].name}.
                            Puedes dejar una parte sin repartir.
                        </Text>
                        {rows.map((row, i) => (
                            <SubsectionRow
                                key={row.id}
                                row={row}
                                position={i + 1}
                                busy={busy}
                                change={(patch) =>
                                    setRows((prev) =>
                                        prev.map((item) =>
                                            item.id === row.id
                                                ? { ...item, ...patch }
                                                : item
                                        )
                                    )
                                }
                                remove={() =>
                                    setRows((prev) =>
                                        prev.filter(
                                            (item) => item.id !== row.id
                                        )
                                    )
                                }
                            />
                        ))}
                        <AuthButton
                            variant="secondary"
                            label="Añadir subsección"
                            disabled={busy}
                            style={{ marginVertical: 12 }}
                            onPress={() => {
                                const id = nextId.current++
                                setRows((prev) => [
                                    ...prev,
                                    { id, name: '', amount: '0.00' },
                                ])
                            }}
                        />
                        {complete &&
                            remaining[index] !== null &&
                            remaining[index] >= 0 && (
                                <Text
                                    accessibilityLiveRegion="polite"
                                    style={s.label}
                                >
                                    Sin repartir · {format(remaining[index])}
                                </Text>
                            )}
                    </View>
                )}
                {summary && (
                    <View style={s.summary}>
                        <Text style={s.assigned}>
                            Asignado · {format(summary.assigned)}
                        </Text>
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[
                                s.balance,
                                summary.available < 0 && s.error,
                            ]}
                        >
                            {summary.available < 0
                                ? '⚠ Te pasas por '
                                : 'Te quedan '}
                            {format(Math.abs(summary.available))}
                        </Text>
                    </View>
                )}
                <AuthButton
                    label="Guardar"
                    loading={busy}
                    disabled={!valid}
                    onPress={submit}
                />
                <AuthButton
                    label="Cancelar"
                    variant="secondary"
                    disabled={busy}
                    onPress={cancel}
                    style={{ marginTop: 10 }}
                />
            </AuthLayout>
        </Modal>
    )
}
const s = StyleSheet.create({
    title: { fontSize: 28, fontWeight: '700', color: c.ink },
    help: { fontSize: 15, color: c.muted, marginVertical: 12 },
    field: { marginBottom: 14, gap: 6 },
    label: { fontSize: 15, fontWeight: '600', color: c.label },
    input: {
        minHeight: 48,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderWidth: 1,
        borderRadius: 14,
        borderColor: c.line,
        backgroundColor: c.surface,
        color: c.ink,
        fontSize: 17,
        fontVariant: ['tabular-nums'],
    },
    active: { borderColor: c.primary },
    summary: { marginVertical: 16, gap: 5 },
    assigned: {
        fontSize: 20,
        fontWeight: '700',
        color: c.ink,
        fontVariant: ['tabular-nums'],
    },
    balance: { fontSize: 17, fontWeight: '600', color: '#12805C' },
    error: { color: c.error },
})
