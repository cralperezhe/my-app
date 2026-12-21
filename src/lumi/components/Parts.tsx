import { MaterialCommunityIcons } from '@expo/vector-icons'
import { StyleSheet, Text, Pressable, TouchableOpacity, View } from 'react-native'
import { colors, radius } from '../theme'

/** Badge redondo de icono con fondo pastel. */
export default function IconBadge({
    icon,
    bg,
    color = colors.primary,
    size = 38,
    iconSize = 20,
    style,
    round = true,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap
    bg?: string
    color?: string
    size?: number
    iconSize?: number
    style?: object
    round?: boolean
}) {
    return (
        <View
            style={[
                {
                    width: size,
                    height: size,
                    borderRadius: round ? size / 2 : radius.tile,
                    backgroundColor: bg ?? colors.purpleBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                },
                style,
            ]}
        >
            <MaterialCommunityIcons name={icon} size={iconSize} color={color} />
        </View>
    )
}

export function StatTile({
    icon,
    bg,
    label,
    value,
    sub,
    color = colors.primary,
    style,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap
    bg?: string
    label: string
    value: string
    sub?: string
    color?: string
    style?: object
}) {
    return (
        <View style={[styles.tile, style]}>
            <IconBadge icon={icon} bg={bg} color={color} />
            <Text style={styles.tileLabel}>{label}</Text>
            <Text style={styles.tileValue}>{value}</Text>
            {!!sub && <Text style={styles.tileSub}>{sub}</Text>}
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
    },
    body: { flex: 1, gap: 1 },
    title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    subtitle: { fontSize: 11.5, color: colors.textMuted },
    rightText: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
    chev: { position: 'absolute', right: 0 },
    tile: { alignItems: 'center', flex: 1, gap: 6 },
    tileLabel: { fontSize: 11.5, color: colors.textMuted },
    tileValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    tileSub: { fontSize: 9.5, color: colors.textMuted, marginTop: -3 },
})

export function ListItem({
    icon,
    bg,
    color = colors.primary,
    title,
    subtitle,
    right,
    rightText,
    onPress,
    round = true,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap
    bg?: string
    color?: string
    title: string
    subtitle?: string
    right?: React.ReactNode
    rightText?: string
    onPress?: () => void
    round?: boolean
}) {
    const Row = (
        <View style={styles.row}>
            <IconBadge
                icon={icon}
                bg={bg}
                color={color}
                size={38}
                round={round}
            />
            <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>
                    {title}
                </Text>
                {!!subtitle && (
                    <Text style={styles.subtitle} numberOfLines={1}>
                        {subtitle}
                    </Text>
                )}
            </View>
            {!!right && right}
            {!!rightText && <Text style={styles.rightText}>{rightText}</Text>}
            {onPress ? (
                <MaterialCommunityIcons
                    name="chevron-right"
                    size={18}
                    color={colors.textMuted}
                />
            ) : null}
        </View>
    )

    if (!onPress) return Row

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
        >
            <IconBadge
                icon={icon}
                bg={bg}
                color={color}
                size={38}
                round={round}
            />
            <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>
                    {title}
                </Text>
                {!!subtitle && (
                    <Text style={styles.subtitle} numberOfLines={1}>
                        {subtitle}
                    </Text>
                )}
            </View>
            {!!right && right}
            {!!rightText && <Text style={styles.rightText}>{rightText}</Text>}
            <MaterialCommunityIcons
                name="chevron-right"
                size={18}
                color={colors.textMuted}
            />
        </Pressable>
    )
}

/** Chip de etiqueta (Tranquila, Reflexiva...). */
export function Chip({ label, bg }: { label: string; bg?: string }) {
    return (
        <View
            style={[
                {
                    backgroundColor: bg ?? colors.blueBg,
                    borderRadius: 999,
                    paddingVertical: 4,
                    paddingHorizontal: 12,
                },
            ]}
        >
            <Text style={{ fontSize: 12, color: colors.textPrimary }}>
                {label}
            </Text>
        </View>
    )
}

/** Barra de progreso lineal. */
export function LinearProgress({
    progress,
    color = colors.mint,
    track = 'rgba(255,255,255,0.7)',
    height = 8,
    radius: r = 999,
    style,
}: {
    progress: number
    color?: string
    track?: string
    height?: number
    radius?: number
    style?: object
}) {
    return (
        <View
            style={[
                {
                    height,
                    borderRadius: r,
                    backgroundColor: track,
                    overflow: 'hidden',
                },
                style,
            ]}
        >
            <View
                style={{
                    width: `${Math.min(100, Math.max(0, progress * 100))}%`,
                    height: '100%',
                    borderRadius: r,
                    backgroundColor: color,
                }}
            />
        </View>
    )
}
