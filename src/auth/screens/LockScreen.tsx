import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import GlassSurface from '../../lumi/components/GlassSurface'
import { AuthButton } from '../components/AuthControls'
import AuthIcon from '../components/AuthIcon'
import AuthLayout from '../components/AuthLayout'
import LumiLogo from '../components/LumiLogo'
import type { UnlockMethod } from '../deviceUnlock'
import { authColors as c } from '../theme'

type Props = {
    faceID: boolean
    checking: 'device' | 'server' | null
    error: string
    unlock: (method: UnlockMethod) => void
    signOut: () => void
}

export default function LockScreen({
    faceID,
    checking,
    error,
    unlock,
    signOut,
}: Props) {
    const busy = !!checking
    const verifying = checking === 'server'
    return (
        <AuthLayout>
            {!faceID ? (
                <View style={s.center}>
                    <LumiLogo size={88} />
                    {error ? (
                        <Text accessibilityRole="alert" style={s.error}>
                            {error}
                        </Text>
                    ) : (
                        <Text style={s.detail}>Verificando tu sesión…</Text>
                    )}
                </View>
            ) : (
                <View style={s.center}>
                    <LumiLogo size={88} />
                    <Text accessibilityRole="header" style={s.title}>
                        Lumi está bloqueado
                    </Text>
                    <Text style={s.detail}>
                        Tus finanzas son privadas.{'\n'}Desbloquea para
                        continuar.
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                            verifying
                                ? 'Verificando tu sesión'
                                : 'Desbloquear con Face ID'
                        }
                        accessibilityState={{ busy, disabled: busy }}
                        disabled={busy}
                        onPress={() => unlock('face')}
                        style={s.face}
                    >
                        <GlassSurface interactive style={s.tile}>
                            {verifying ? (
                                <ActivityIndicator
                                    size="large"
                                    color={c.primary}
                                />
                            ) : (
                                <AuthIcon
                                    name="face-id"
                                    size={42}
                                    color={c.link}
                                />
                            )}
                        </GlassSurface>
                        <Text style={s.hint}>
                            {verifying
                                ? 'Verificando tu sesión…'
                                : 'Mira tu iPhone para entrar'}
                        </Text>
                    </Pressable>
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
            )}
            <View style={s.actions}>
                <AuthButton
                    label={faceID ? 'Usar código del iPhone' : 'Reintentar'}
                    variant="secondary"
                    onPress={() => unlock('device')}
                    disabled={busy}
                />
                <Pressable
                    accessibilityRole="button"
                    onPress={signOut}
                    style={s.logout}
                >
                    <Text style={s.logoutText}>Cerrar sesión</Text>
                </Pressable>
            </View>
        </AuthLayout>
    )
}

const s = StyleSheet.create({
    center: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 20,
        paddingBottom: 80,
    },
    title: {
        marginTop: 26,
        color: c.ink,
        fontWeight: '700',
        fontSize: 30,
        lineHeight: 36,
        letterSpacing: -0.8,
        textAlign: 'center',
    },
    detail: {
        marginTop: 8,
        fontSize: 17,
        lineHeight: 25,
        color: c.muted,
        textAlign: 'center',
    },
    face: { marginTop: 56, alignItems: 'center', gap: 14 },
    tile: {
        width: 96,
        height: 96,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    hint: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '600',
        color: c.ink,
        textAlign: 'center',
    },
    error: {
        marginTop: 16,
        fontSize: 15,
        lineHeight: 21,
        color: c.error,
        textAlign: 'center',
    },
    actions: { paddingHorizontal: 12, gap: 8 },
    logout: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    logoutText: { fontSize: 15, color: c.muted },
})
