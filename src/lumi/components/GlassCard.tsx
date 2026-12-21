import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import GlassSurface from './GlassSurface'
import { glassShadow, radius } from '../theme'

/** Tarjeta base de Lumi: liquid glass nativo, superficie sólida en fallback. */
export default function GlassCard({
    children,
    style,
    padding = 16,
    radius: r = radius.card,
    tint,
}: {
    children: ReactNode
    style?: object
    padding?: number
    radius?: number
    tint?: string
}) {
    return (
        <GlassSurface
            tint={tint}
            style={[
                {
                    borderRadius: r,
                    padding,
                    overflow: 'hidden',
                },
                glassShadow,
                style,
            ]}
        >
            {children}
        </GlassSurface>
    )
}

export const styles = StyleSheet.create({})
