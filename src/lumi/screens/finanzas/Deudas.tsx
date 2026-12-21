import { StyleSheet, Text, View } from 'react-native'
import GlassCard from '../../components/GlassCard'
import GradientButton from '../../components/GradientButton'
import IconBadge, { LinearProgress } from '../../components/Parts'
import SectionRow from '../../components/SectionRow'
import { colors, accent } from '../../theme'

const DEBTS = [
    {
        icon: 'card-account-details-outline',
        bg: colors.purpleMd,
        color: accent.purpleDeep,
        name: 'Nu',
        sub: 'Tarjeta de crédito',
        amount: '$850.00',
        due: 'Vence el 17 abr',
    },
    {
        icon: 'credit-card-outline',
        bg: colors.blueBg,
        color: accent.blueTone,
        name: 'BBVA',
        sub: 'Tarjeta de crédito · vence el 21 abr',
        amount: '$1,240.00',
    },
    {
        icon: 'home-city-outline',
        bg: colors.blueBg,
        color: accent.blueTone,
        name: 'Renta',
        sub: 'Departamento · vence el 01 may',
        amount: '$4,250.00',
    },
]

const PAYMENTS = [
    { day: '17', month: 'ABR', name: 'Nu', amount: '$850.00' },
    { day: '21', month: 'ABR', name: 'BBVA', amount: '$1,240.00' },
    { day: '01', month: 'MAY', name: 'Renta', amount: '$4,250.00' },
]

/** Pestaña "Deudas" de Finanzas. */
export default function FinanzasDeudas({hidden=false}: {hidden?:boolean} = {}) {
    return (
        <View style={styles.wrap}>
            {/* Deuda total */}
            <GlassCard tint={colors.purpleBg}>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Deuda total</Text>
                    <Text style={styles.monthLink}>Abril 2024</Text>
                </View>
                <Text style={styles.big}>{hidden ? '••••' : '$6,340.00'}</Text>
                <LinearProgress
                    progress={0.42}
                    color={accent.purpleTone}
                    track="rgba(255,255,255,0.6)"
                    style={{ marginTop: 12 }}
                />
                <View style={[styles.rowBetween, { marginTop: 8 }]}>
                    <Text style={styles.note}>
                        {hidden ? 'Has pagado •••• de ••••' : 'Has pagado $4,660.00 de $11,000'}
                    </Text>
                    <Text style={[styles.note, { fontWeight: '700' }]}>
                        42%
                    </Text>
                </View>
            </GlassCard>

            {/* Mis deudas */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Mis deudas</Text>
                    <Text style={styles.monthLink}>3 activas</Text>
                </View>
                {DEBTS.map((d) => (
                    <View key={d.name} style={{ marginBottom: 16 }}>
                        <View style={styles.dHead}>
                            <IconBadge
                                icon={d.icon as never}
                                bg={d.bg}
                                color={d.color}
                                size={36}
                            />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.dName}>{d.name}</Text>
                                <Text style={styles.dSub}>{d.sub}</Text>
                            </View>
                            <Text style={styles.dAmount}>{hidden ? '••••' : d.amount}</Text>
                        </View>
                        {!!d.due && (
                            <View style={styles.dueChip}>
                                <Text style={styles.dueText}>{d.due}</Text>
                            </View>
                        )}
                    </View>
                ))}
            </GlassCard>

            <GradientButton
                label="Agregar deuda"
                icon="plus"
                variant="secondary"
            />

            {/* Calendario de pagos */}
            <GlassCard>
                <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Calendario de pagos</Text>
                    <Text style={styles.monthLink}>Ver todos ›</Text>
                </View>
                {PAYMENTS.map((p) => (
                    <View key={p.name} style={styles.payRow}>
                        <View style={styles.payDate}>
                            <Text style={styles.payDay}>{p.day}</Text>
                            <Text style={styles.payMonth}>{p.month}</Text>
                        </View>
                        <Text style={styles.payName}>{p.name}</Text>
                        <View style={{ flex: 1 }} />
                        <Text style={styles.payAmount}>{hidden ? '••••' : p.amount}</Text>
                        <Text style={styles.payChev}>{' › '}</Text>
                    </View>
                ))}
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
    },
    cardTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    monthLink: { fontSize: 12.5, color: colors.primary, fontWeight: '600' },
    big: {
        fontSize: 34,
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: -1,
        marginTop: 4,
    },
    note: { fontSize: 12, color: colors.textMuted },
    dHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    dLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    dName: { fontSize: 14.5, fontWeight: '700', color: colors.textPrimary },
    dSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
    dAmount: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    dueChip: {
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(180,156,240,0.25)',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 3,
        marginTop: 5,
    },
    dueText: { fontSize: 10.5, color: accent.purpleDeep, fontWeight: '600' },
    payRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 9,
    },
    payDate: {
        width: 40,
        alignItems: 'flex-start',
        paddingVertical: 2,
    },
    payDay: {
        fontSize: 15,
        fontWeight: '800',
        color: colors.primary,
        lineHeight: 17,
    },
    payMonth: { fontSize: 9, color: colors.textMuted, fontWeight: '700' },
    payName: {
        flex: 1,
        fontSize: 14,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    payAmount: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    payChev: { color: colors.textMuted, fontSize: 14 },
})
