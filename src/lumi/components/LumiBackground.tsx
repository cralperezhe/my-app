import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { gradient } from '../theme'

/** Fondo pastel degradado de Lumi (rosa → lavanda → menta). */
export default function LumiBackground({ children }: { children: ReactNode }) {
    return (
        <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={gradient.background}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.9, y: 1 }}
        >
            {children}
        </LinearGradient>
    )
}
