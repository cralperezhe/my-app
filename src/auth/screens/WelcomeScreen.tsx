import LumiLogo from '../components/LumiLogo'
import { StyleSheet, Text, View } from 'react-native'
import { AuthButton, TextAction } from '../components/AuthControls'
import AuthIcon, { type AuthIconName } from '../components/AuthIcon'
import AuthLayout from '../components/AuthLayout'
import { authColors as c } from '../theme'

const features: { icon: AuthIconName; title: string; detail: string }[] = [
    {
        icon: 'wallet',
        title: 'Reparte tu quincena',
        detail: 'Asigna tu sueldo por secciones.',
    },
    {
        icon: 'card',
        title: 'Controla tus tarjetas',
        detail: 'Mira cuánto debes y en qué.',
    },
    { icon: 'lock', title: 'Solo tuyo', detail: 'Protegido con Face ID.' },
]
export default function WelcomeScreen({
    onLogin,
    onRegister,
    onLegal,
}: {
    onLogin: () => void
    onRegister: () => void
    onLegal: (kind: 'terms' | 'privacy') => void
}) {
    return (
        <AuthLayout welcome>
            <LumiLogo />
            <Text accessibilityRole="header" style={s.title}>
                Tus quincenas y{'\n'}tus tarjetas, en orden.
            </Text>
            <Text style={s.subtitle}>
                Reparte tu sueldo y sigue lo que debes, sin complicarte.
            </Text>
            <View style={s.features}>
                {features.map((feature) => (
                    <View key={feature.icon} style={s.feature}>
                        <View style={s.badge}>
                            <AuthIcon
                                name={feature.icon}
                                color={c.link}
                                size={21}
                            />
                        </View>
                        <View style={s.featureCopy}>
                            <Text style={s.featureTitle}>{feature.title}</Text>
                            <Text style={s.detail}>{feature.detail}</Text>
                        </View>
                    </View>
                ))}
            </View>
            <View style={s.footer}>
                <AuthButton label="Comenzar" onPress={onRegister} />
                <AuthButton
                    label="Ya tengo cuenta"
                    variant="secondary"
                    onPress={onLogin}
                />
                <View style={s.legal}>
                    <Text style={s.legalText}>Al continuar aceptas los </Text>
                    <TextAction
                        label="Términos de uso"
                        onPress={() => onLegal('terms')}
                    >
                        <Text style={s.legalLink}>Términos</Text>
                    </TextAction>
                    <Text style={s.legalText}> y el </Text>
                    <TextAction onPress={() => onLegal('privacy')}>
                        <Text style={s.legalLink}>Aviso de privacidad.</Text>
                    </TextAction>
                </View>
            </View>
        </AuthLayout>
    )
}
const s = StyleSheet.create({
    title: {
        marginTop: 26,
        fontSize: 40,
        lineHeight: 43,
        letterSpacing: -1.3,
        fontWeight: '700',
        color: c.ink,
    },
    subtitle: { fontSize: 18, lineHeight: 26, color: c.muted, marginTop: 14 },
    features: { gap: 18, marginTop: 30, marginBottom: 40 },
    feature: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    badge: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: c.lavender,
        alignItems: 'center',
        justifyContent: 'center',
    },
    featureCopy: { flex: 1, gap: 3 },
    featureTitle: { fontSize: 17, fontWeight: '600', color: c.ink },
    detail: { fontSize: 15, lineHeight: 21, color: c.muted },
    footer: { marginTop: 'auto', gap: 12 },
    legal: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
    },
    legalText: { fontSize: 12, color: c.muted },
    legalLink: { fontSize: 12 },
})
