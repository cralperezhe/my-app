import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useEffect, useState } from 'react'
import TabView from 'react-native-bottom-tabs'
import GlassCard from '../components/GlassCard'
import ScreenHeader from '../components/ScreenHeader'
import GradientButton from '../components/GradientButton'
import PillTabs from '../components/PillTabs'
import IconBadge, { ListItem } from '../components/Parts'
import SectionRow from '../components/SectionRow'
import { colors, accent, radius } from '../theme'

export type CalendarEvent = {
    id: string
    title: string
    when: string
    icon: keyof typeof MaterialCommunityIcons.glyphMap
    bg: string
    color: string
}

export const EVENTS: CalendarEvent[] = [
    {
        id: 'terapia',
        title: 'Terapia psicológica',
        when: '16:00 – 17:00',
        icon: 'calendar-month-outline',
        bg: colors.purpleMd,
        color: accent.purpleDeep,
    },
    {
        id: 'bbva',
        title: 'Pagar tarjeta BBVA',
        when: 'Todo el día',
        icon: 'wallet-outline',
        bg: colors.mintBg,
        color: accent.mintTone,
    },
    {
        id: 'cumpleanos',
        title: 'Cumpleaños',
        when: '18:00 · Mamá',
        icon: 'cake-variant-outline',
        bg: colors.pinkBg,
        color: accent.pinkTone,
    },
]

// Vista mock de Abril 2024 (empieza en lunes y tiene 30 días)
const APRIL_2024: (number | null)[][] = [
    [1, 2, 3, 4, 5, 6, 7],
    [8, 9, 10, 11, 12, 13, 14],
    [15, 16, 17, 18, 19, 20, 21],
    [22, 23, 24, 25, 26, 27, 28],
    [29, 30, null, null, null, null, null],
]
const DAYS_WITH_EVENT = [3, 9, 21, 24]
const SELECTED_DAY = 17
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Pantalla "Calendario" con detalle de evento (modal liquid glass). */
export default function Calendario({
    pendingEventId,
    onEventShown,
    onSection,
    section,
}: {
    pendingEventId: string | null
    onEventShown: () => void
    section: string
    onSection: (s: string) => void
}) {
    const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null)

    // El evento pendiente (desde Mi día) abre su detalle al llegar aquí
    useEffect(() => {
        if (!pendingEventId) return
        const ev = EVENTS.find((e) => e.id === pendingEventId)
        if (ev) setDetailEvent(ev)
        onEventShown()
    }, [pendingEventId])

    return (
        <View style={styles.wrap}>
            <ScreenHeader
                icon="calendar-month-outline"
                iconBg={colors.yellowBg}
                title="Calendario"
                subtitle="Tus planes, en equilibrio"
            />

            {/* Secciones superiores: barra liquid glass */}
            <PillTabs
                tabs={['Calendario', 'Tareas', 'Recordatorios']}
                value={section}
                onChange={onSection}
            />

            {section === 'Calendario' && (
                <ScrollView
                    contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
                    showsVerticalScrollIndicator={false}
                >
                    <CalendarView onOpen={setDetailEvent} />
                </ScrollView>
            )}
            {section !== 'Calendario' && (
                <GlassCard>
                    <Text style={placeholder.title}>{section}</Text>
                    <Text style={placeholder.hint}>
                        Maquetado pendiente — componentes listos en
                        src/lumi/components
                    </Text>
                </GlassCard>
            )}

            {/* Detalle del evento (modal nativo + superficie liquid glass) */}
            <Modal
                visible={detailEvent !== null}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setDetailEvent(null)}
            >
                <Pressable
                    style={styles.scrim}
                    onPress={() => setDetailEvent(null)}
                >
                    <GlassCard radius={radius.tile + 6} padding={20}>
                        {!!detailEvent && (
                            <>
                                <View style={styles.detailHead}>
                                    <IconBadge
                                        icon={detailEvent.icon}
                                        bg={detailEvent.bg}
                                        color={detailEvent.color}
                                        size={40}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.detailTitle}>
                                            {detailEvent.title}
                                        </Text>
                                        <Text style={styles.detailWhen}>
                                            {detailEvent.when}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.detailBody}>
                                    17 de abril · Sin recordatorio adicional.
                                </Text>
                                <GradientButton
                                    label="Cerrar"
                                    icon="close"
                                    variant="secondary"
                                    onPress={() => setDetailEvent(null)}
                                    style={{ marginTop: 12 }}
                                />
                            </>
                        )}
                    </GlassCard>
                </Pressable>
            </Modal>
        </View>
    )
}

function CalendarView({ onOpen }: { onOpen: (e: CalendarEvent) => void }) {
    return (
        <View style={{ gap: 10, marginTop: 4 }}>
            {/* Cuadrícula del mes */}
            <GlassCard>
                <View style={styles.monthRow}>
                    <MaterialCommunityIcons
                        name="chevron-left"
                        size={20}
                        color={colors.textMuted}
                    />
                    <Text style={styles.monthTitle}>Abril 2024</Text>
                    <MaterialCommunityIcons
                        name="chevron-right"
                        size={20}
                        color={colors.textMuted}
                    />
                </View>
                <View style={styles.weekRow}>
                    {WEEKDAYS.map((d) => (
                        <Text key={d} style={styles.weekDay}>
                            {d}
                        </Text>
                    ))}
                </View>
                {APRIL_2024.map((week, i) => (
                    <View key={i} style={styles.weekRow}>
                        {week.map((day, j) => {
                            if (day === null)
                                return (
                                    <View key={j} style={styles.dayCell} />
                                )
                            const selected = day === SELECTED_DAY
                            const hasEvent = DAYS_WITH_EVENT.includes(day)
                            return (
                                <View key={j} style={styles.dayCell}>
                                    <View
                                        style={[
                                            styles.dayBubble,
                                            selected && styles.daySelected,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.dayText,
                                                selected && styles.dayTextSelected,
                                            ]}
                                        >
                                            {day}
                                        </Text>
                                    </View>
                                    {hasEvent && !selected && (
                                        <View style={styles.eventDot} />
                                    )}
                                </View>
                            )
                        })}
                    </View>
                ))}
            </GlassCard>

            {/* Eventos del día */}
            <SectionRow title="Hoy, 17 de abril" actionLabel="3 eventos" />
            <GlassCard padding={8}>
                {EVENTS.map((ev) => (
                    <ListItem
                        key={ev.id}
                        icon={ev.icon}
                        bg={ev.bg}
                        color={ev.color}
                        title={ev.title}
                        subtitle={ev.when}
                        onPress={() => onOpen(ev)}
                    />
                ))}
            </GlassCard>

            <GradientButton label="Nuevo evento" icon="plus" />
            <Text style={styles.footerText}>
                Todo lo importante, en un solo lugar.
            </Text>
        </View>
    )
}

const placeholder = StyleSheet.create({
    title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    hint: { marginTop: 6, fontSize: 13, color: colors.textMuted },
})

const styles = StyleSheet.create({
    wrap: { gap: 10 },
    scrim: {
        flex: 1,
        backgroundColor: 'rgba(43,34,81,0.35)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    detailHead: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
        marginBottom: 10,
    },
    detailTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    detailWhen: { fontSize: 13, color: colors.textMuted },
    detailBody: { fontSize: 13, color: colors.textSecondary },
    monthRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    monthTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    weekRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    weekDay: {
        width: 34,
        textAlign: 'center',
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMuted,
        marginBottom: 4,
    },
    dayCell: {
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayBubble: {
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    daySelected: { backgroundColor: colors.primary },
    dayText: { fontSize: 13, color: colors.textPrimary },
    dayTextSelected: { color: '#fff', fontWeight: '700' },
    eventDot: {
        position: 'absolute',
        bottom: 3,
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.primary,
    },
    footerText: {
        textAlign: 'center',
        fontSize: 12.5,
        color: colors.textMuted,
    },
})
