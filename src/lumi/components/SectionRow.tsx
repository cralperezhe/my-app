import { MaterialCommunityIcons } from '@expo/vector-icons'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { colors } from '../theme'

/** Fila de sección: 'Tus áreas' + 'Ver todo ›'. */
export default function SectionRow({
    title,
    actionLabel,
    onAction,
    style,
}: {
    title: string
    actionLabel?: string
    onAction?: () => void
    style?: object
}) {
    return (
        <View style={[styles.row, style]}>
            <Text style={styles.title}>{title}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    title: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    action: { flexDirection: 'row', alignItems: 'center' },
    actionText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary,
        marginRight: 1,
    },
})
