import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import GlassCard from '../components/GlassCard'
import ScreenHeader from '../components/ScreenHeader'
import SectionRow from '../components/SectionRow'
import IconBadge, { StatTile, ListItem } from '../components/Parts'
import { colors, radius, accent } from '../theme'

// Psicología del color por área: verde=dinero, rosa=emociones,
// lavanda=mente/reflexión, azul=tiempo/planificación
const AREA_TINTS = {
    finanzas: { bg: colors.mintBg, color: accent.mintTone },
    bienestar: { bg: colors.pinkBg, color: accent.pinkTone },
    diario: { bg: colors.purpleBg, color: accent.purpleTone },
    calendario: { bg: colors.blueBg, color: accent.blueTone },
} as const

const STATS = [
    {
        icon: 'credit-card-outline' as const,
        bg: colors.mintBg,
        color: accent.indigoTone,
        label: 'Balance',
        value: '$8,550',
    },
    {
        icon: 'foot-print' as const,
        bg: colors.lilacBg,
        color: accent.indigoTone,
        label: 'Pasos',
        value: '6,850',
    },
    {
        icon: 'water' as const,
        bg: colors.blueBg,
        color: accent.blueTone,
        label: 'Agua',
        value: '6 vasos',
    },
    {
        icon: 'emoticon-happy-outline' as const,
        bg: colors.lilacRoseBg,
        color: accent.mauveTone,
        label: 'Ánimo',
        value: 'Bien',
    },
]

const AREAS = [
    {
        key: 'finanzas',
        title: 'Finanzas',
        desc: 'Organiza tus gastos y deudas',
    },
    {
        key: 'bienestar',
        title: 'Bienestar',
        desc: 'Salud, emociones, mente y hábitos',
    },
    {
        key: 'diario',
        title: 'Diario',
        desc: 'Momentos, reflexiones y notas',
    },
    {
        key: 'calendario',
        title: 'Calendario',
        desc: 'Eventos, tareas y recordatorios',
    },
] as const

const AREA_ICONS = {
    finanzas: 'wallet-outline',
    bienestar: 'heart-outline',
    diario: 'book-open-variant',
    calendario: 'calendar-month-outline',
} as const

/** Pantalla "Mi día". */
export default function MiDia({
    onNavigateArea,
    onOpenEvent,
}: {
    onNavigateArea: (tabKey: (typeof AREAS)[number]['key']) => void
    onOpenEvent: (eventId: string) => void
}) {
    return (
        <View style={styles.wrap}>
            <ScreenHeader
                icon="white-balance-sunny"
                iconBg={colors.purpleBg}
                title="Mi día"
                subtitle="Miércoles, 17 de abril"
            />
            <View style={{ marginTop: 4 }}>
                <Text style={styles.greeting}>{'¡Buenos días, María!'}</Text>
                <Text style={styles.greetingSub}>
                    Un nuevo día para cuidar de ti.
                </Text>
            </View>

            {/* Resumen rápido del día */}
            <GlassCard style={{ marginTop: 12 }}>
                <View style={styles.statsRow}>
                    {STATS.map((s) => (
                        <StatTile
                            key={s.label}
                            icon={s.icon}
                            bg={s.bg}
                            label={s.label}
                            value={s.value}
                        />
                    ))}
                </View>
            </GlassCard>

            {/* Áreas */}
            <SectionRow
                title="Tus áreas"
                actionLabel="Ver todo"
                style={{ marginTop: 4 }}
            />
            <View style={styles.areasGrid}>
                {AREAS.map((area) => {
                    const tint = AREA_TINTS[area.key]
                    return (
                        <Pressable
                            key={area.key}
                            onPress={() => onNavigateArea(area.key)}
                            style={styles.areaTile}
                        >
                            <GlassCard
                                tint={tint.bg}
                                style={styles.areaCard}
                                radius={radius.tile + 4}
                            >
                                <View style={styles.areaTop}>
                                    <MaterialCommunityIcons
                                        name={AREA_ICONS[area.key]}
                                        size={22}
                                        color={tint.color}
                                    />
                                    <MaterialCommunityIcons
                                        name="arrow-top-right"
                                        size={16}
                                        color={tint.color}
                                    />
                                </View>
                                <Text style={styles.areaTitle}>
                                    {area.title}
                                </Text>
                                <Text style={styles.areaDesc}>{area.desc}</Text>
                            </GlassCard>
                        </Pressable>
                    )
                })}
            </View>

            {/* Próximo evento */}
            <GlassCard padding={14}>
                <ListItem
                    icon="calendar-month-outline"
                    bg={colors.purpleBg}
                    title="Terapia psicológica"
                    subtitle="Hoy · 16:00 – 17:00"
                    onPress={() => onOpenEvent('terapia')}
                />
            </GlassCard>

            {/* Recuérdalo */}
            <GlassCard tint="rgba(242,228,251,0.5)">
                <View style={styles.reminder}>
                    <IconBadge
                        icon="auto-fix"
                        bg={colors.purpleMd}
                        color={accent.purpleDeep}
                        size={34}
                        iconSize={19}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.reminderTitle}>Recuérdalo</Text>
                        <Text style={styles.reminderBody}>
                            No tienes que hacerlo todo hoy. Los pequeños pasos
                            también cuentan.
                        </Text>
                    </View>
                </View>
            </GlassCard>
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: { gap: 10 },
    greeting: {
        fontSize: 21,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    greetingSub: { fontSize: 14, color: colors.textSecondary, marginTop: 3 },
    statsRow: { flexDirection: 'row', gap: 8 },
    areasGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    areaTile: {
        flexBasis: '47.5%',
        flexGrow: 1,
    },
    areaCard: {
        padding: 14,
        minHeight: 120,
        justifyContent: 'space-between',
        gap: 2,
    },
    areaTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    areaTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    areaDesc: {
        fontSize: 12,
        color: colors.textSecondary,
        lineHeight: 16,
    },
    reminder: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    reminderTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 2,
    },
    reminderBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
})
