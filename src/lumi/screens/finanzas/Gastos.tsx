import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, View } from 'react-native'
import GlassCard from '../../components/GlassCard'
import GradientButton from '../../components/GradientButton'
import IconBadge, { ListItem } from '../../components/Parts'
import SectionRow from '../../components/SectionRow'
import { colors, accent } from '../../theme'

const BARS = [
    { day: 'Lun', h: 62, colors: ['#9CD8EF', '#C2A6F2'] },
    { day: 'Mar', h: 96, colors: ['#F3B6CE', '#C9A8F4'] },
    { day: 'Mié', h: 72, colors: ['#B7AEF5', '#9D8DF2'] },
    { day: 'Jue', h: 92, colors: ['#9FE4C8', '#B49CF0'] },
    { day: 'Vie', h: 78, colors: ['#A9D4F7', '#B9A8F5'] },
    { day: 'Sáb', h: 84, colors: ['#C3B1F7', '#9F8CF3'] },
    { day: 'Dom', h: 50, colors: ['#F6C4D8', '#D9A9EE'] },
]

const CATS = [
    { icon: 'cart-outline', bg: colors.mintBg, color: accent.mintTone, name: 'Alimentación', amount: '$760', pct: '30%' },
    { icon: 'bus', bg: colors.pinkBg, color: accent.pinkTone, name: 'Transporte', amount: '$450', pct: '18%' },
    { icon: 'heart-pulse', bg: colors.pinkBg, color: accent.pinkTone, name: 'Salud', amount: '$380', pct: '15%' },
    { icon: 'home-outline', bg: colors.blueBg, color: accent.blueTone, name: 'Vivienda', amount: '$430', pct: '17%' },
    { icon: 'coffee-outline', bg: colors.purpleBg, color: accent.purpleTone, name: 'Ocio', amount: '$300', pct: '12%' },
    { icon: 'dots-horizontal', bg: colors.yellowBg, color: accent.yellowTone, name: 'Otros', amount: '$210', pct: '8%' },
]

/** Pestaña "Gastos" de Finanzas. */
export default function FinanzasGastos({hidden=false}: {hidden?:boolean} = {}) {
    return (
        <View style={styles.wrap}>
            {/* Resumen del mes */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.month}>Abril 2024</Text>
                    <Text style={styles.monthLink}>Este mes ›</Text>
                </View>
                <Text style={styles.big}>{hidden ? '••••' : '$2,530.00'}</Text>
                <Text style={styles.sub}>Total de gastos</Text>
                {/* Barras por día */}
                <View style={styles.chartRow}>
                    {BARS.map((b) => (
                        <View key={b.day} style={styles.chartCol}>
                            <View style={styles.chartBarSlot}>
                                <LinearGradient
                                    colors={b.colors as [string, string]}
                                    start={{ x: 0.5, y: 1 }}
                                    end={{ x: 0.5, y: 0 }}
                                    style={[
                                        styles.chartBar,
                                        { height: b.h },
                                    ]}
                                />
                            </View>
                            <Text style={styles.chartDay}>{b.day}</Text>
                        </View>
                    ))}
                </View>
            </GlassCard>

            <View style={{ gap: 10 }}>
                <GlassCard>
                    {CATS.map((c, i) => (
                        <View key={c.name}>
                            <ListItem
                                icon={c.icon as never}
                                bg={c.bg}
                                color={c.color}
                                title={c.name}
                                rightText={hidden ? '••••' : c.amount}
                                right={
                                    <Text style={styles.catPct}>{c.pct}</Text>
                                }
                            />
                            {i < CATS.length - 1 && (
                                <View style={styles.divider} />
                            )}
                        </View>
                    ))}
                </GlassCard>
            </View>

            <GradientButton label="Agregar gasto" icon="plus" />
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
    month: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    monthLink: { fontSize: 12.5, color: colors.primary, fontWeight: '600' },
    big: {
        fontSize: 30,
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: -1,
        marginTop: 2,
    },
    sub: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
    chartRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginTop: 14,
    },
    chartCol: { alignItems: 'center', gap: 6, flex: 1 },
    chartBarSlot: { height: 100, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
    chartBar: { width: 20, borderRadius: 8 },
    chartDay: { fontSize: 10.5, color: colors.textMuted },
    catPct: { fontSize: 12, color: colors.textMuted, marginRight: 26 },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(128,118,150,0.25)',
        marginLeft: 52,
    },
})
