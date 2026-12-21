import { StyleSheet, Text, View } from 'react-native'
import GlassCard from '../../components/GlassCard'
import GradientButton from '../../components/GradientButton'
import IconBadge, { LinearProgress } from '../../components/Parts'
import SectionRow from '../../components/SectionRow'
import { colors, accent } from '../../theme'

const BUDGETS = [
    {
        icon: 'cart-outline',
        bg: colors.mintBg,
        color: accent.mintTone,
        name: 'Alimentación',
        spent: '$1,600',
        total: '$2,500',
        pct: 64,
    },
    {
        icon: 'bus',
        bg: colors.pinkBg,
        color: accent.pinkTone,
        name: 'Transporte',
        spent: '$900',
        total: '$2,000',
        pct: 45,
    },
    {
        icon: 'heart-pulse',
        bg: colors.pinkBg,
        color: accent.pinkTone,
        name: 'Salud',
        spent: '$1,000',
        total: '$2,000',
        pct: 50,
    },
    {
        icon: 'home-outline',
        bg: colors.blueBg,
        color: accent.blueTone,
        name: 'Vivienda',
        spent: '$1,600',
        total: '$3,000',
        pct: 53,
    },
    {
        icon: 'coffee-outline',
        bg: colors.purpleBg,
        color: accent.purpleTone,
        name: 'Ocio',
        spent: '$600',
        total: '$2,000',
        pct: 30,
    },
    {
        icon: 'dots-horizontal',
        bg: colors.yellowBg,
        color: accent.yellowTone,
        name: 'Otros',
        spent: '$1,200',
        total: '$3,500',
        pct: 34,
    },
]

/** Pestaña "Presupuestos" de Finanzas. */
export default function FinanzasPresupuestos() {
    return (
        <View style={styles.wrap}>
            {/* Presupuesto mensual */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Presupuesto mensual</Text>
                    <Text style={styles.monthLink}>Abril ›</Text>
                </View>
                <View style={styles.budgetRow}>
                    <Text style={styles.big}>{'$6,900'}</Text>
                    <Text style={styles.of}>{' de $15,000.00'}</Text>
                </View>
                <LinearProgress
                    progress={0.46}
                    color={accent.mintTone}
                    track="rgba(128,118,150,0.18)"
                    style={{ marginTop: 12 }}
                />
                <View style={styles.rowBetween}>
                    <Text style={[styles.note, { color: accent.greenDeep }]}>
                        $8,100 disponibles
                    </Text>
                    <Text style={styles.note}>46%</Text>
                </View>
            </GlassCard>

            {/* Por categoría */}
            <SectionRow title="Por categoría" actionLabel="Editar" />
            <GlassCard>
                {BUDGETS.map((b, i) => (
                    <View key={b.name}>
                        <View style={styles.bHead}>
                            <View style={styles.bLeft}>
                                <IconBadge
                                    icon={b.icon as never}
                                    bg={b.bg}
                                    color={b.color}
                                    size={34}
                                    iconSize={17}
                                />
                                <View>
                                    <Text style={styles.bName}>{b.name}</Text>
                                    <Text style={styles.bAmount}>
                                        {b.spent} / {b.total}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.bPct}>{b.pct}%</Text>
                        </View>
                        <LinearProgress
                            progress={b.pct / 100}
                            color={accent.mintTone}
                            track="rgba(128,118,150,0.15)"
                            height={6}
                            style={{
                                marginLeft: 46,
                                marginTop: -4,
                                marginBottom: 16,
                            }}
                        />
                        {i < BUDGETS.length - 1 && (
                            <View style={styles.divider} />
                        )}
                    </View>
                ))}
            </GlassCard>

            <GradientButton
                label="Crear presupuesto"
                icon="plus"
                variant="secondary"
            />
            <Text style={styles.footer}>
                Vas por buen camino. Mantén tu equilibrio.
            </Text>
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: { gap: 12, paddingTop: 12 },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    monthLink: { fontSize: 12.5, color: colors.primary, fontWeight: '600' },
    budgetRow: { flexDirection: 'row', alignItems: 'baseline' },
    big: {
        fontSize: 30,
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: -1,
    },
    of: { fontSize: 13, color: colors.textMuted },
    note: { fontSize: 12, fontWeight: '600', marginTop: 8 },
    bHead: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    bLeft: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    bName: {
        fontSize: 14.5,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    bAmount: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
    bPct: { fontSize: 12.5, color: colors.textSecondary },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(128,118,150,0.25)',
        marginBottom: 14,
    },
    footer: {
        textAlign: 'center',
        fontSize: 12.5,
        color: colors.textMuted,
    },
})
