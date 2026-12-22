import GlassSurface from '../lumi/components/GlassSurface'
import { useEffect, useMemo, useState } from 'react'
import {
    Pressable,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import AuthLayout from '../auth/components/AuthLayout'
import AuthIcon from '../auth/components/AuthIcon'
import { authColors as c } from '../auth/theme'
import type { Preferences } from '../settings/preferences'
import {
    initialPlan,
    moneyFormatter,
    period,
    sections,
    totals,
    type Plan,
} from './plan'
import PlanEditor from './PlanEditor'

type Props = {
    onEditing?: (editing: boolean) => void
    prefs: Preferences
    save: (plan: Plan) => Promise<void>
}

function Summary({
    plan,
    format,
    masked,
}: {
    plan: Plan
    format: (amount: number) => string
    masked: boolean
}) {
    const { assigned, available, progress } = totals(plan)
    const exceeded = available < 0
    const { fontScale, width } = useWindowDimensions()
    return (
        <View style={[s.card, s.summary]}>
            <Text style={s.caption}>Sueldo quincenal</Text>
            <Text style={s.income}>{format(plan.income)}</Text>
            <View
                style={s.track}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Sueldo asignado"
                accessibilityValue={
                    masked
                        ? { text: 'Oculto' }
                        : { min: 0, max: 100, now: Math.round(progress * 100) }
                }
            >
                {!masked && (
                    <View
                        style={[
                            s.bar,
                            {
                                width: (progress * 100 + '%') as `${number}%`,
                                backgroundColor: exceeded ? c.error : c.primary,
                            },
                        ]}
                    />
                )}
            </View>
            <View
                style={[
                    s.totals,
                    (fontScale > 1.25 || width < 350) && s.stacked,
                ]}
            >
                <View style={s.stat}>
                    <Text style={s.meta}>Asignado</Text>
                    <Text style={s.total}>{format(assigned)}</Text>
                </View>
                <View style={s.stat}>
                    <Text style={[s.meta, s.right]}>
                        {exceeded && !masked ? '⚠ Te pasas' : 'Disponible'}
                    </Text>
                    <Text
                        style={[
                            s.total,
                            s.right,
                            {
                                color:
                                    exceeded && !masked ? c.error : '#12805C',
                            },
                        ]}
                    >
                        {format(Math.abs(available))}
                    </Text>
                </View>
            </View>
        </View>
    )
}

export default function ExpensesScreen({ prefs, save, onEditing }: Props) {
    const plan: Plan = prefs.plan ?? initialPlan
    const [revealed, setRevealed] = useState(false)
    const [editing, setEditing] = useState<number | null>(null)
    const [today, setToday] = useState(() => new Date())
    useEffect(() => {
        const timer = setTimeout(
            () => setToday(new Date()),
            new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate() + 1
            ).getTime() - today.getTime()
        )
        return () => clearTimeout(timer)
    }, [today])
    const format = useMemo(
        () => moneyFormatter(prefs.currency),
        [prefs.currency]
    )
    const masked = prefs.hidden && !revealed
    const show = masked ? () => '••••' : format
    const { fontScale, width } = useWindowDimensions()
    const compact = fontScale > 1.2 || width < 365
    function edit(index: number) {
        if (!masked) {
            onEditing?.(true)
            setEditing(index)
        }
    }
    return (
        <AuthLayout>
            <View style={s.heading}>
                <Text accessibilityRole="header" style={s.title}>
                    Gastos
                </Text>
                {prefs.hidden ? (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                            masked ? 'Mostrar montos' : 'Ocultar montos'
                        }

                        onPress={() => setRevealed(!revealed)}
                    >
                        <GlassSurface interactive style={s.eye}>
                            <AuthIcon
                                name={masked ? 'eye' : 'eye-off'}
                                color={c.primary}
                            />
                        </GlassSurface>
                    </Pressable>
                ) : null}
            </View>
            <Text style={s.period}>{period(today, prefs.split)}</Text>
            {!prefs.plan && (
                <Text style={s.example}>
                    Plan de ejemplo · Edita los montos para personalizarlo.
                </Text>
            )}
            <Summary plan={plan} format={show} masked={masked} />
            <View style={s.sectionHeader}>
                <Text accessibilityRole="header" style={s.sectionTitle}>
                    Secciones
                </Text>
                <Pressable
                    accessibilityRole="button"
                    disabled={masked}
                    accessibilityLabel="Editar plan"
                    onPress={() => edit(-1)}
                    style={({ pressed }) => [
                        s.edit,
                        (pressed || masked) && s.dim,
                    ]}
                >
                    <Feather name="edit-3" size={16} color={c.link} />
                    <Text style={s.editText}>Editar plan</Text>
                </Pressable>
            </View>
            <View style={[s.card, s.list]}>
                {sections.map(({ name, detail: example, color }, i) => {
                    const items = plan.subsections?.[i]
                    const detail = masked
                        ? ''
                        : items?.length
                          ? items.map((item) => item.name).join(' · ')
                          : prefs.plan
                            ? 'Sin subsecciones'
                            : example
                    return (
                        <Pressable
                            key={name}
                            accessibilityRole="button"
                            accessibilityLabel={[
                                name,
                                detail,
                                show(plan.amounts[i]),
                            ]
                                .filter(Boolean)
                                .join(', ')}
                            accessibilityHint="Editar presupuesto y subsecciones"
                            disabled={masked}
                            onPress={() => edit(i)}
                            style={({ pressed }) => [
                                s.row,
                                pressed && s.pressed,
                            ]}
                        >
                            <View style={[s.dot, { backgroundColor: color }]} />
                            <View style={[s.content, i > 0 && s.line]}>
                                <View style={[s.body, compact && s.stacked]}>
                                    <View style={s.copy}>
                                        <Text style={s.name}>{name}</Text>
                                        {detail ? (
                                            <Text
                                                numberOfLines={2}
                                                style={s.detail}
                                            >
                                                {detail}
                                            </Text>
                                        ) : null}
                                    </View>
                                    <Text style={s.amount}>
                                        {show(plan.amounts[i])}
                                    </Text>
                                </View>
                                <Feather
                                    name="chevron-right"
                                    color="#ADAAC0"
                                    size={17}
                                />
                            </View>
                        </Pressable>
                    )
                })}
            </View>
            {editing !== null && (
                <PlanEditor
                    plan={plan}
                    example={!prefs.plan}
                    index={editing}
                    currency={prefs.currency}
                    save={save}
                    close={() => {
                        onEditing?.(false)
                        setEditing(null)
                    }}
                />
            )}
        </AuthLayout>
    )
}
const s = StyleSheet.create({
    example: { color: c.label, fontSize: 15, marginBottom: 10 },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    eye: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: 22,
    },
    title: {
        fontSize: 34,
        lineHeight: 41,
        fontWeight: '700',
        letterSpacing: -0.9,
        color: c.ink,
    },
    period: {
        color: c.muted,
        fontSize: 15,
        lineHeight: 20,
        marginTop: 2,
        marginBottom: 20,
    },
    card: {
        backgroundColor: c.surface,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#E3E2EA',
        overflow: 'hidden',
    },
    summary: { padding: 20 },
    caption: {
        fontSize: 13,
        lineHeight: 17,
        fontWeight: '500',
        color: c.label,
    },
    income: {
        fontSize: 34,
        lineHeight: 41,
        fontWeight: '700',
        letterSpacing: -0.85,
        color: c.ink,
        marginTop: 2,
        fontVariant: ['tabular-nums'],
    },
    track: {
        height: 8,
        borderRadius: 4,
        backgroundColor: '#ECEAF4',
        marginVertical: 14,
        overflow: 'hidden',
    },
    bar: { height: 8, borderRadius: 4 },
    totals: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    stat: { flexShrink: 1 },
    meta: { color: c.muted, fontSize: 12, lineHeight: 16 },
    total: {
        color: c.ink,
        fontSize: 20,
        lineHeight: 24,
        fontWeight: '700',
        letterSpacing: -0.4,
        fontVariant: ['tabular-nums'],
    },
    right: { textAlign: 'right' },
    sectionHeader: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 26,
        marginBottom: 10,
        paddingHorizontal: 4,
    },
    sectionTitle: {
        fontSize: 20,
        lineHeight: 25,
        fontWeight: '700',
        color: c.ink,
        letterSpacing: -0.4,
    },
    edit: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
    dim: { opacity: 0.5 },
    editText: { fontSize: 17, color: c.link, fontWeight: '600' },
    list: { marginBottom: 90 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 16,
    },
    pressed: { backgroundColor: c.lavender },
    dot: { height: 10, width: 10, borderRadius: 5 },
    line: { borderTopWidth: 1, borderTopColor: '#EFEEF5' },
    content: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 65,
        paddingRight: 16,
        paddingVertical: 10,
    },
    body: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
        flexWrap: 'wrap',
    },
    copy: { flexGrow: 1, flexShrink: 1 },
    stacked: { flexDirection: 'column', alignItems: 'flex-start' },
    name: { fontSize: 17, lineHeight: 22, fontWeight: '600', color: c.ink },
    detail: { fontSize: 13, lineHeight: 18, color: c.muted },
    amount: {
        fontSize: 17,
        lineHeight: 22,
        fontWeight: '600',
        color: c.ink,
        fontVariant: ['tabular-nums'],
    },
})
