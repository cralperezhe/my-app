import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, View } from 'react-native'
import GlassCard from '../../components/GlassCard'
import SectionRow from '../../components/SectionRow'
import DonutChart from '../../components/DonutChart'
import IconBadge, { ListItem } from '../../components/Parts'
import { colors, accent, gradient } from '../../theme'
import GlassSurface from '../../components/GlassSurface'

const CATS = [
    { name: 'Alimentación', pct: 30, color: accent.purpleDeep },
    { name: 'Transporte', pct: 18, color: accent.pinkDeep },
    { name: 'Salud', pct: 15, color: accent.blueDeep },
    { name: 'Vivienda', pct: 17, color: accent.mintDeep },
    { name: 'Ocio', pct: 12, color: accent.greenDeep },
    { name: 'Otros', pct: 8, color: accent.yellowDeep },
]

const BARS = [
    { day: 'Lun', h: 62, colors: ['#9CD8EF', '#C2A6F2'] },
    { day: 'Mar', h: 96, colors: ['#F3B6CE', '#C9A8F4'] },
    { day: 'Mié', h: 72, colors: ['#B7AEF5', '#9D8DF2'] },
    { day: 'Jue', h: 92, colors: ['#9FE4C8', '#B49CF0'] },
    { day: 'Vie', h: 78, colors: ['#A9D4F7', '#B9A8F5'] },
    { day: 'Sáb', h: 84, colors: ['#C3B1F7', '#9F8CF3'] },
    { day: 'Dom', h: 50, colors: ['#F6C4D8', '#D9A9EE'] },
]

/** Pestaña "Resumen" de Finanzas. */
export default function FinanzasResumen() {
    return (
        <View style={styles.wrap}>
            {/* Balance disponible */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Balance disponible</Text>
                    <Text style={styles.dateAccent}>Abril 2024</Text>
                </View>
                <Text style={styles.big}>{'$12,450.00'}</Text>
                <Text style={styles.trend}>↗ 8.2% vs. el mes anterior</Text>
            </GlassCard>

            {/* Ingresos y gastos */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Ingresos y gastos</Text>
                    <Text style={styles.monthLink}>Este mes ›</Text>
                </View>
                <View style={styles.ioRow}>
                    <View style={{ flex: 1, gap: 4 }}>
                        <Text
                            style={[
                                styles.ioLabel,
                                { color: accent.greenDeep },
                            ]}
                        >
                            ↗ Ingresos
                        </Text>
                        <Text style={styles.ioValue}>{'$10,000.00'}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                        <Text
                            style={[styles.ioLabel, { color: accent.pinkDeep }]}
                        >
                            ↘ Gastos
                        </Text>
                        <Text style={styles.ioValue}>{'$7,550.00'}</Text>
                    </View>
                </View>
                {/* Barra tricolor: menta + lavanda + rosa */}
                <View style={styles.ioBarWrap}>
                    <LinearGradient
                        colors={['#8FE0C8', '#57C7A3']}
                        style={{ flex: 28, height: 6, borderRadius: 3 }}
                    />
                    <LinearGradient
                        colors={gradient.primary}
                        style={{ flex: 44, height: 6 }}
                    />
                    <LinearGradient
                        colors={['#F7A8C6', '#F491B4']}
                        style={{ flex: 28, height: 6, borderRadius: 3 }}
                    />
                </View>
            </GlassCard>

            {/* Gastos por categoría */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Gastos por categoría</Text>
                    <Text style={styles.monthLink}>Ver todo ›</Text>
                </View>
                <View style={styles.donutRow}>
                    <View style={styles.donutWrap}>
                        <DonutChart
                            size={140}
                            stroke={24}
                            segments={CATS.map((c) => ({
                                id: c.name,
                                color: c.color,
                                value: c.pct,
                            }))}
                        />
                        <View style={styles.donutCenter} pointerEvents="none">
                            <Text style={styles.donutValue}>{'$7,550'}</Text>
                            <Text style={styles.donutSub}>Total del mes</Text>
                        </View>
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                        {CATS.map((c) => (
                            <View key={c.name} style={styles.legendRow}>
                                <View
                                    style={[
                                        styles.legendDot,
                                        { backgroundColor: c.color },
                                    ]}
                                />
                                <Text style={styles.legendName}>{c.name}</Text>
                                <Text style={styles.legendPct}>{c.pct}%</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </GlassCard>

            {/* Acciones rápidas */}
            <SectionRow title="Acciones rápidas" />
            <View style={styles.quickRow}>
                {[
                    { icon: 'plus', label: 'Agregar\ngasto' },
                    {
                        icon: 'arrow-bottom-left-thin',
                        label: 'Agregar\ningreso',
                    },
                    { icon: 'cash-usd-outline', label: 'Crear\npresupuesto' },
                    { icon: 'chart-line-variant', label: 'Ver\nestadísticas' },
                ].map((a) => (
                    <GlassCard
                        key={a.label}
                        padding={10}
                        radius={16}
                        style={styles.quickTile}
                    >
                        <IconBadge
                            icon={a.icon as never}
                            bg={colors.purpleBg}
                            color={colors.primary}
                            size={32}
                            iconSize={17}
                        />
                        <Text style={styles.quickLabel}>{a.label}</Text>
                    </GlassCard>
                ))}
            </View>

            {/* Próximos pagos */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Próximos pagos</Text>
                    <Text style={styles.monthLink}>Ver todos ›</Text>
                </View>
                <ListItem
                    icon="card-account-details-outline"
                    bg={colors.purpleBg}
                    color={accent.purpleTone}
                    title="Nu"
                    subtitle="Tarjeta de crédito · 17 abr"
                    rightText="$850.00"
                />
                <ListItem
                    icon="credit-card-outline"
                    bg={colors.blueBg}
                    color={accent.purpleTone}
                    title="BBVA"
                    subtitle="Tarjeta de crédito · 21 abr"
                    rightText="$1,240.00"
                />
            </GlassCard>
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: { gap: 12, paddingTop: 12 },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    sub: { fontSize: 13, color: colors.textMuted },
    dateAccent: { fontSize: 12, color: colors.primary, fontWeight: '600' },
    big: {
        fontSize: 34,
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: -1,
    },
    trend: { fontSize: 12.5, color: accent.greenDeep, marginTop: 6 },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    monthLink: { fontSize: 12.5, color: colors.primary, fontWeight: '600' },
    ioRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
    ioLabel: { fontSize: 12, fontWeight: '600' },
    ioValue: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: -0.5,
    },
    ioBarWrap: {
        flexDirection: 'row',
        gap: 2,
        borderRadius: 3,
        overflow: 'hidden',
    },
    donutRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
    donutWrap: { width: 140, height: 140 },
    donutCenter: {
        position: 'absolute',
        inset: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    donutValue: {
        fontSize: 19,
        fontWeight: '800',
        color: colors.textPrimary,
    },
    donutSub: { fontSize: 10.5, color: colors.textMuted },
    legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    legendDot: { width: 9, height: 9, borderRadius: 5 },
    legendName: { flex: 1, fontSize: 12.5, color: colors.textPrimary },
    legendPct: { fontSize: 12.5, color: colors.textMuted },
    quickRow: { flexDirection: 'row', gap: 10 },
    quickTile: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
        paddingVertical: 12,
        paddingHorizontal: 4,
    },
    quickLabel: {
        fontSize: 11,
        color: colors.textSecondary,
        textAlign: 'center',
    },
})
