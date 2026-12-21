import { forwardRef, useCallback, useState, type ReactNode } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    type TextInputInstance,
    View,
    type TextInputProps,
    type StyleProp,
    type ViewStyle,
} from 'react-native'
import GlassSurface from '../../lumi/components/GlassSurface'
import { authColors as c } from '../theme'
import AuthIcon, { type AuthIconName } from './AuthIcon'

export function AuthButton({
    label,
    onPress,
    variant = 'primary',
    textColor,
    loading = false,
    loadingLabel = label,
    disabled = false,
    icon,
    style,
}: {
    label: string
    onPress: () => void
    variant?: 'primary' | 'secondary' | 'apple'
    textColor?: string
    loading?: boolean
    loadingLabel?: string
    disabled?: boolean
    icon?: ReactNode
    style?: StyleProp<ViewStyle>
}) {
    const dark = variant !== 'secondary'
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{
                disabled: disabled || loading,
                busy: loading,
            }}
            disabled={disabled || loading}
            onPress={onPress}
            style={({ pressed }) => [
                s.button,
                s[variant],
                style,
                pressed && s.pressed,
                disabled && s.disabled,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={dark ? c.surface : c.primary} />
            ) : (
                icon
            )}
            <Text
                style={[
                    s.buttonText,
                    { color: textColor ?? (dark ? c.surface : c.ink) },
                ]}
            >
                {loading ? loadingLabel : label}
            </Text>
        </Pressable>
    )
}

export function TextAction({
    children,
    onPress,
    label,
    disabled = false,
}: {
    children: ReactNode
    onPress: () => void
    label?: string
    disabled?: boolean
}) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            disabled={disabled}
            style={({ pressed }) => [s.textAction, pressed && s.pressed]}
        >
            <Text style={s.link}>{children}</Text>
        </Pressable>
    )
}

export function AuthIconButton({
    onPress,
    icon,
    label,
    disabled = false,
}: {
    onPress: () => void
    icon: 'back' | 'close'
    label: string
    disabled?: boolean
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            style={s.iconButton}
        >
            <GlassSurface interactive style={s.iconButton}>
                <AuthIcon name={icon} size={20} color={c.ink} />
            </GlassSurface>
        </Pressable>
    )
}

type FieldProps = TextInputProps & {
    label: string
    icon: AuthIconName
    error?: string
    password?: boolean
    passwordLabel?: string
}
export const AuthField = forwardRef<TextInputInstance, FieldProps>(
    function AuthField(
        {
            label,
            icon,
            error,
            password = false,
            passwordLabel = 'contraseña',
            onFocus,
            onBlur,
            ...props
        },
        ref
    ) {
        const [visible, setVisible] = useState(false)
        const [focused, setFocused] = useState(false)
        useFocusEffect(useCallback(() => () => setVisible(false), []))
        return (
            <View style={s.fieldGroup}>
                <Text nativeID={`${props.testID}-label`} style={s.label}>
                    {label}
                </Text>
                <View
                    style={[
                        s.field,
                        focused && s.focused,
                        !!error && s.invalid,
                    ]}
                >
                    <AuthIcon name={icon} />
                    <TextInput
                        {...props}
                        ref={ref}
                        accessibilityLabel={label}
                        accessibilityHint={error}
                        placeholderTextColor={c.muted}
                        style={s.input}
                        secureTextEntry={password && !visible}
                        autoCapitalize={props.autoCapitalize ?? 'none'}
                        autoCorrect={false}
                        onFocus={(event) => {
                            setFocused(true)
                            onFocus?.(event)
                        }}
                        onBlur={(event) => {
                            setFocused(false)
                            onBlur?.(event)
                        }}
                    />
                    {password ? (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`${visible ? 'Ocultar' : 'Mostrar'} ${passwordLabel}`}
                            onPress={() => setVisible((value) => !value)}
                            style={s.eye}
                        >
                            <AuthIcon name={visible ? 'eye-off' : 'eye'} />
                        </Pressable>
                    ) : null}
                </View>
                {error ? (
                    <Text
                        accessibilityRole="alert"
                        accessibilityLiveRegion="polite"
                        style={s.error}
                    >
                        {error}
                    </Text>
                ) : null}
            </View>
        )
    }
)

export const EmailField = forwardRef<
    TextInputInstance,
    TextInputProps & { error?: string }
>(function EmailField(props, ref) {
    return (
        <AuthField
            ref={ref}
            label="Correo electrónico"
            icon="mail"
            placeholder="correo@ejemplo.com"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            {...props}
        />
    )
})

export const PasswordField = forwardRef<
    TextInputInstance,
    Omit<FieldProps, 'icon' | 'password'> & { newPassword?: boolean }
>(function PasswordField({ newPassword = false, ...props }, ref) {
    return (
        <AuthField
            ref={ref}
            icon="lock"
            password
            autoComplete={newPassword ? 'new-password' : 'current-password'}
            textContentType={newPassword ? 'newPassword' : 'password'}
            passwordRules={
                newPassword ? 'minlength: 10; maxlength: 200;' : undefined
            }
            {...props}
        />
    )
})

const s = StyleSheet.create({
    button: {
        minHeight: 56,
        borderRadius: 30,
        paddingHorizontal: 20,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 10,
    },
    primary: {
        backgroundColor: c.primary,
        boxShadow: '0px 8px 18px #5B3FD630',
    },
    secondary: {
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.line,
    },
    apple: { backgroundColor: c.ink },
    buttonText: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
    pressed: { opacity: 0.75 },
    disabled: { opacity: 0.5 },
    textAction: {
        minHeight: 44,
        justifyContent: 'center',
        paddingVertical: 10,
    },
    link: { fontSize: 15, fontWeight: '600', color: c.link },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fieldGroup: { gap: 8 },
    label: { fontSize: 13, fontWeight: '500', color: c.label },
    field: {
        minHeight: 56,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.surface,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 5,
        gap: 12,
    },
    focused: { borderColor: c.link, boxShadow: '0px 0px 0px 3px #6040E81A' },
    invalid: { borderColor: c.error },
    input: {
        flex: 1,
        minWidth: 0,
        fontSize: 17,
        color: c.ink,
        paddingVertical: 15,
    },
    eye: {
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    error: { fontSize: 13, color: c.error, lineHeight: 18 },
})
