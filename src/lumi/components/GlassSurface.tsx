import {
    GlassView,
    isGlassEffectAPIAvailable,
    isLiquidGlassAvailable,
} from 'expo-glass-effect'
import type { ReactNode } from 'react'
import { Platform, View } from 'react-native'
import { colors } from '../theme'

const glassOn =
    Platform.OS === 'ios' &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable()

/**
 * Superficie liquid glass NATIVA (expo-glass-effect).
 * Regla del proyecto: nunca imitar liquid glass — donde el sistema lo
 * soporta es GlassView; donde no, se usa una superficie sólida simple,
 * sin simulaciones (bordes translúcidos, sombras fake, etc.).
 */
export default function GlassSurface({
    children,
    style,
    tint,
    interactive = false,
    clear = false,
}: {
    children: ReactNode
    style?: object
    tint?: string
    interactive?: boolean
    clear?: boolean
}) {
    if (glassOn) {
        return (
            <GlassView
                glassEffectStyle={clear ? 'clear' : 'regular'}
                tintColor={tint}
                isInteractive={interactive}
                colorScheme="light"
                style={style}
            >
                {children}
            </GlassView>
        )
    }
    return <View style={[style, { backgroundColor: colors.surfaceSolid }]}>
        {children}
    </View>
}
