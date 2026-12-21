import Svg, { Circle, Defs, G, Stop, LinearGradient as SvgGradient } from 'react-native-svg'

/** Dona multicolor (gastos por categoría), segmentos por valor, con hueco central. */
export default function DonutChart({
    size = 150,
    stroke = 26,
    segments,
    children,
}: {
    size?: number
    stroke?: number
    segments: { id: string; color: string; value: number }[]
    children?: React.ReactNode
}) {
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r
    const total = segments.reduce((s, seg) => s + seg.value, 0) || 1
    let acc = 0
    const gap = 2 // separación entre segmentos (en px de arco)
    const center = size / 2

    return (
        <Svg width={size} height={size}>
            <Defs>
                {segments.map((s) => (
                    <SvgGradient
                        key={s.id}
                        id={`gs-${s.id}`}
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >
                        <Stop offset="0%" stopColor={s.color} stopOpacity={0.92} />
                        <Stop offset="100%" stopColor={s.color} />
                    </SvgGradient>
                ))}
            </Defs>
            <G transform={`rotate(-90, ${center}, ${center})`}>
                {segments.map((s) => {
                    const frac = s.value / total
                    const dash = Math.max(0.01, frac * c - gap)
                    const rot = ((acc + gap / 2) / c) * 360
                    acc += frac * c
                    return (
                        <Circle
                            key={s.id}
                            cx={center}
                            cy={center}
                            r={r}
                            stroke={`url(#gs-${s.id})`}
                            strokeWidth={stroke}
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={`${dash} ${c - dash}`}
                            transform={`rotate(${rot}, ${center}, ${center})`}
                        />
                    )
                })}
            </G>
        </Svg>
    )
}
