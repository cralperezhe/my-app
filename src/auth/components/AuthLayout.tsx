import type { ReactNode } from 'react'
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { authColors as c } from '../theme'

export default function AuthLayout({
    children,
    welcome = false,
}: {
    children: ReactNode
    welcome?: boolean
}) {
    const insets = useSafeAreaInsets()
    return (
        <LinearGradient
            colors={['#EEE8FC', c.background, c.background]}
            locations={[0, 0.36, 1]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.2, y: 0.65 }}
            style={s.fill}
        >
            <KeyboardAvoidingView
                style={s.fill}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    contentInsetAdjustmentBehavior="never"
                    contentContainerStyle={[
                        s.content,
                        {
                            paddingHorizontal: welcome ? 24 : 20,
                            paddingTop: Math.max(
                                insets.top + (welcome ? 24 : 8),
                                welcome ? 76 : 60
                            ),
                            paddingBottom: Math.max(insets.bottom + 8, 32),
                        },
                    ]}
                >
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
        </LinearGradient>
    )
}
const s = StyleSheet.create({
    fill: { flex: 1 },
    content: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
})
