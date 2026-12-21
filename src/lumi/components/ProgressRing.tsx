import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg'
import type { ReactNode } from 'react'

/** Anillo de progreso (83% en 'Tu progreso') con degradado morado. */
export default function ProgressRing({
    size = 130,
    stroke = 14,
    progress,
    colors = ['#9F7BF3', '#7C5CE0'],
    children,
}: {
    size?: number
    stroke?: number
    progress: number
    colors?: [string, string]
    children?: ReactNode
}) {
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r
    const dash = Math.max(0.001, Math.min(1, progress)) * c

    return (
        <Svg width={size} height={size} style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Defs>
                <LinearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor={colors[0]} />
                    <Stop offset="100%" stopColor={colors[1]} />
                </LinearGradient>
            </Defs>
            <G transform={`rotate(-90, ${size / 2}, ${size / 2})`}>
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth={stroke}
                    fill="none"
                />
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke="url(#ringGrad)"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={`${dash} ${c - dash}`}
                />
            </G>
        </Svg>
    )
}
