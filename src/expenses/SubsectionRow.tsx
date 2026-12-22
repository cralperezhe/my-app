import { useState } from 'react'
import {
    Alert,
    PanResponder,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import { authColors as c } from '../auth/theme'
import { cents } from './plan'

export type Row = { id: number; name: string; amount: string }
type Props = {
    row: Row
    position: number
    busy: boolean
    change: (patch: Partial<Pick<Row, 'name' | 'amount'>>) => void
    remove: () => void
}

export default function SubsectionRow({
    row,
    position,
    busy,
    change,
    remove,
}: Props) {
    const [focus, setFocus] = useState('')
    const label = row.name.trim() || 'subsección ' + position
    function confirm() {
        if (busy) return
        Alert.alert(
            '¿Eliminar ' + label + '?',
            'El monto quedará sin repartir dentro de la sección.',
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: remove },
            ]
        )
    }
    const swipe = PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) =>
            !busy && !focus && g.dx < -18 && -g.dx > 2 * Math.abs(g.dy),
        onPanResponderRelease: (_, g) => {
            if (g.dx < -72) confirm()
        },
    })
    return (
        <View style={s.card} {...swipe.panHandlers}>
            <View style={s.heading}>
                <Text style={s.label}>Subsección {position}</Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={'Eliminar ' + label}
                    disabled={busy}
                    onPress={confirm}
                    style={s.delete}
                >
                    <Feather name="trash-2" size={19} color={c.label} />
                </Pressable>
            </View>
            <Text style={s.caption}>Nombre</Text>
            <TextInput
                accessibilityLabel={'Nombre de subsección ' + position}
                editable={!busy}
                value={row.name}
                maxLength={200}
                onChangeText={(name) => change({ name })}
                onFocus={() => setFocus('name')}
                onBlur={() => setFocus('')}
                style={[s.input, focus === 'name' && s.active]}
            />
            <Text style={s.caption}>Monto</Text>
            <TextInput
                accessibilityLabel={'Monto de subsección ' + position}
                editable={!busy}
                value={row.amount}
                keyboardType="decimal-pad"
                selectTextOnFocus
                onChangeText={(amount) => change({ amount })}
                onFocus={() => setFocus('amount')}
                onBlur={() => setFocus('')}
                style={[s.input, focus === 'amount' && s.active]}
            />
            {!row.name.trim() || cents(row.amount) === null ? (
                <Text style={s.caption}>
                    Indica un nombre y un monto con hasta dos decimales.
                </Text>
            ) : null}
        </View>
    )
}
const s = StyleSheet.create({
    card: {
        backgroundColor: c.surface,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: c.line,
        paddingHorizontal: 14,
        paddingBottom: 14,
        gap: 6,
        marginTop: 10,
    },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    label: { fontSize: 17, fontWeight: '600', color: c.ink, flexShrink: 1 },
    delete: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    caption: { color: c.label, fontSize: 15 },
    input: {
        fontSize: 17,
        color: c.ink,
        paddingHorizontal: 12,
        paddingVertical: 10,
        minHeight: 46,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.line,
        fontVariant: ['tabular-nums'],
    },
    active: { borderColor: c.primary },
})
