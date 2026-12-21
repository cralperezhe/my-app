import { LinearGradient } from 'expo-linear-gradient'
import {
    GlassView,
    isGlassEffectAPIAvailable,
    isLiquidGlassAvailable,
} from 'expo-glass-effect'
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { colors, gradient } from '../theme'

const glassOn =
    Platform.OS === 'ios' &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable()

/**
 * Barra superior de secciones (Resumen/Gastos/...): UNA sola barra
 * liquid glass nativa (GlassView) tipo cápsula con el indicador de
 * sección activa como píldora destacada, según el mockup.
 */
export default function PillTabs({
    tabs,
    value,
    onChange,
}: {
    tabs: string[]
    value: string
    onChange: (tab: string) => void
}) {
    const Bar = (
        <View style={styles.row}>
            {tabs.map((tab) => {
                const active = tab === value
                return (
                    <TouchableOpacity
                        key={tab}
                        activeOpacity={0.8}
                        style={styles.tab}
                        onPress={() => onChange(tab)}
                    >
                        {active ? (
                            <LinearGradient
                                colors={gradient.primary}
                                start={{ x: 0, y: 0.5 }}
                                end={{ x: 1, y: 0.5 }}
                                style={styles.activePill}
                            >
                                <Text style={styles.activeText}>{tab}</Text>
                            </LinearGradient>
                        ) : (
                            <View style={styles.idleCenter}>
                                <Text style={styles.tabText}>{tab}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                )
            })}
        </View>
    )

    if (glassOn) {
        return (
            <GlassView
                glassEffectStyle="regular"
                colorScheme="light"
                isInteractive
                style={styles.glassBar}
            >
                {Bar}
            </GlassView>
        )
    }
    return (
        <View style={[styles.glassBar, { backgroundColor: colors.surfaceSolid }]}>
            {Bar}
        </View>
    )
}

const styles = StyleSheet.create({
    glassBar: {
        borderRadius: 999,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        height: 46,
        paddingVertical: 6,
        paddingHorizontal: 6,
    },
    tab: {
        flex: 1,
        alignSelf: 'stretch',
        borderRadius: 999,
    },
    activePill: {
        flex: 1,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
    },
    idleCenter: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabText: {
        fontSize: 13,
        fontWeight: '500',
        color: colors.textSecondary,
    },
    activeText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#fff',
    },
})
