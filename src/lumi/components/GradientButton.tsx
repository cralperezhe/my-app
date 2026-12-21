import { LinearGradient } from 'expo-linear-gradient'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import GlassSurface from './GlassSurface'
import { colors, glassShadow, gradient, radius } from '../theme'

/**
 * Botón destacado de Lumi.
 * variant 'primary' → botón relleno de acento degradado (Apple: los botones
 * prominentes usan relleno, no vidrio).
 * variant 'secondary' → control liquid glass con isInteractive (respuesta
 * táctil nativa del sistema al presionar).
 */
export default function GradientButton({
    label,
    icon,
    onPress,
    variant = 'primary',
    style,
}: {
    label: string
    icon?: keyof typeof MaterialCommunityIcons.glyphMap
    onPress?: () => void
    variant?: 'primary' | 'secondary'
    style?: object
}) {
    if (variant === 'secondary') {
        return (
            <TouchableOpacity
                activeOpacity={0.85}
                onPress={onPress}
                style={[
                    { borderRadius: radius.pill, overflow: 'hidden' },
                    glassShadow,
                    style,
                ]}
            >
                <GlassSurface interactive style={styles.button}>
                    <View
                        style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Plus icon={icon ?? 'plus'} />
                        <Text style={[styles.label, { color: colors.primary }]}>
                            {label}
                        </Text>
                    </View>
                </GlassSurface>
            </TouchableOpacity>
        )
    }
    return (
        <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={style}>
            <LinearGradient
                colors={gradient.primary}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[
                    {
                        borderRadius: radius.pill,
                        borderWidth: 0,
                    },
                    styles.button,
                    glassShadow,
                ]}
            >
                <Plus icon={icon ?? 'plus'} color="#fff" />
                <Text style={styles.label}>{label}</Text>
            </LinearGradient>
        </TouchableOpacity>
    )
}

function Plus({
    icon,
    color = colors.primary,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap
    color?: string
}) {
    return (
        <MaterialCommunityIcons
            name={icon}
            size={19}
            color={color}
            style={{ marginRight: 8 }}
        />
    )
}

const styles = StyleSheet.create({
    button: {
        minHeight: 52,
        alignItems: 'stretch',
        justifyContent: 'center',
        borderRadius: radius.pill,
        paddingHorizontal: 18,
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        color: '#fff',
    },
})
