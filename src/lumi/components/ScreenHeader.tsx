import { MaterialCommunityIcons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { colors, radius } from '../theme'

/** Encabezado de pantalla: ícono pastel + título + subtítulo, con slot derecho. */
export default function ScreenHeader({
    icon,
    iconBg,
    title,
    subtitle,
    right,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap
    iconBg?: string
    title: string
    subtitle?: string
    right?: React.ReactNode
}) {
    return (
        <View style={styles.row}>
            <View
                style={[
                    styles.iconWrap,
                    { backgroundColor: iconBg ?? colors.purpleBg },
                ]}
            >
                <MaterialCommunityIcons
                    name={icon}
                    size={22}
                    color={colors.primary}
                />
            </View>
            <View style={styles.titles}>
                <Text style={styles.title}>{title}</Text>
                {!!subtitle && (
                    <Text style={styles.subtitle}>{subtitle}</Text>
                )}
            </View>
            {right}
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 6,
    },
    iconWrap: {
        width: 46,
        height: 46,
        borderRadius: radius.headerIcon,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titles: {
        flex: 1,
        justifyContent: 'center',
        gap: 2,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    subtitle: {
        fontSize: 12.5,
        color: colors.textMuted,
        marginTop: 2,
    },
})
