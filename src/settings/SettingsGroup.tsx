import type { ComponentProps, ReactNode } from 'react'
import { View, Text, Switch, Pressable, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import AuthIcon from '../auth/components/AuthIcon'
import { authColors as c } from '../auth/theme'

export function SettingsGroup({
    title,
    children,
}: {
    title: string
    children: ReactNode
}) {
    return (
        <View style={s.group}>
            <Text accessibilityRole="header" style={s.caption}>
                {title}
            </Text>
            <View style={s.card}>{children}</View>
        </View>
    )
}

type RowProps = {
    title: string
    icon: keyof typeof Feather.glyphMap | 'face-id'
    danger?: boolean
    first?: boolean
    disabled?: boolean
} & (
    | { value: boolean; onChange: (value: boolean) => void; onPress?: never }
    | { value?: string; onPress: () => void; onChange?: never }
)
export function SettingsRow(props: RowProps) {
    const { title, icon, danger, first, value, disabled } = props
    const color = danger ? c.error : c.link
    const toggle = typeof value === 'boolean'
    return (
        <Pressable
            accessibilityRole={toggle ? 'switch' : 'button'}
            accessibilityLabel={title}
            accessibilityValue={
                typeof value === 'string' ? { text: value } : undefined
            }
            accessibilityState={{
                disabled,
                checked: toggle ? value : undefined,
            }}
            disabled={disabled}
            onPress={() => {
                if (props.onChange) props.onChange(!value)
                else props.onPress()
            }}
            style={({ pressed }) => [
                s.row,
                pressed && s.pressed,
                disabled && s.disabled,
            ]}
        >
            <View style={[s.icon, danger && s.danger]}>
                {icon === 'face-id' ? (
                    <AuthIcon name="face-id" color={color} size={17} />
                ) : (
                    <Feather
                        name={icon}
                        color={color}
                        size={16}
                        accessible={false}
                    />
                )}
            </View>
            <View style={[s.content, !first && s.line]}>
                <Text style={[s.label, danger && { color }]}>{title}</Text>
                {toggle ? (
                    <Switch
                        accessible={false}
                        pointerEvents="none"
                        value={value}
                        disabled={disabled}
                        trackColor={{ true: c.primary, false: '#D4D3DD' }}
                        ios_backgroundColor="#D4D3DD"
                    />
                ) : (
                    <>
                        {value ? <Text style={s.value}>{value}</Text> : null}
                        <Feather
                            name="chevron-right"
                            size={17}
                            color="#ADABC0"
                        />
                    </>
                )}
            </View>
        </Pressable>
    )
}
const s = StyleSheet.create({
    group: { marginTop: 22, gap: 8 },
    caption: {
        color: c.muted,
        fontSize: 13,
        lineHeight: 17,
        fontWeight: '600',
        letterSpacing: 0.4,
        paddingLeft: 6,
    },
    card: {
        backgroundColor: c.surface,
        borderColor: '#ECEBF2',
        borderWidth: 1,
        borderRadius: 24,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        gap: 12,
    },
    icon: {
        height: 32,
        width: 32,
        borderRadius: 10,
        backgroundColor: c.lavender,
        alignItems: 'center',
        justifyContent: 'center',
    },
    danger: { backgroundColor: '#FFEBE8' },
    content: {
        minHeight: 53,
        paddingVertical: 10,
        paddingRight: 16,
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    line: { borderTopColor: '#EFEEF5', borderTopWidth: 1 },
    label: { flex: 1, color: c.ink, fontSize: 17, lineHeight: 23 },
    value: { color: c.muted, fontSize: 15, flexShrink: 1 },
    pressed: { backgroundColor: c.background },
    disabled: { opacity: 0.55 },
})
