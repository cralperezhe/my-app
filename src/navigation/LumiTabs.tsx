import { useState, useEffect } from 'react'
import {
    ActivityIndicator,
    Platform,
    Pressable,
    Text,
    View,
    Alert,
} from 'react-native'
import { createNativeBottomTabNavigator } from '@bottom-tabs/react-navigation'
import AuthLayout from '../auth/components/AuthLayout'
import AuthIcon from '../auth/components/AuthIcon'
import { authColors as c } from '../auth/theme'
import Gastos from '../lumi/screens/finanzas/Gastos'
import Deudas from '../lumi/screens/finanzas/Deudas'
import SettingsScreen, { type AccountActions } from '../settings/SettingsScreen'
import {
    loadPreferences,
    savePreferences,
    type Preferences,
} from '../settings/preferences'

export type MainTabs = {
    gastos: undefined
    tarjetas: undefined
    ajustes: undefined
}
const Tabs = createNativeBottomTabNavigator<MainTabs>()
const symbols = {
    gastos: 'wallet.bifold',
    tarjetas: 'creditcard',
    ajustes: 'slider.horizontal.3',
} as const
type Props = AccountActions & {
    initialTab: keyof MainTabs
    onTabFocus: (tab: keyof MainTabs) => void
}

function FinanceScreen({
    cards,
    hidden,
    currency,
}: {
    cards?: boolean
    hidden: boolean
    currency: string
}) {
    const [revealed, setRevealed] = useState(false)
    const mask = hidden && !revealed
    return (
        <AuthLayout>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 16,
                }}
            >
                <Text
                    accessibilityRole="header"
                    style={{
                        flex: 1,
                        fontSize: 34,
                        fontWeight: '700',
                        letterSpacing: -0.9,
                        color: c.ink,
                    }}
                >
                    {cards ? 'Tarjetas' : 'Gastos'}
                </Text>
                <Text style={{ color: c.muted }}>{currency}</Text>
                {hidden ? (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                            mask ? 'Mostrar montos' : 'Ocultar montos'
                        }
                        style={{ padding: 12 }}
                        onPress={() => setRevealed(!revealed)}
                    >
                        <AuthIcon
                            name={mask ? 'eye' : 'eye-off'}
                            color={c.primary}
                        />
                    </Pressable>
                ) : null}
            </View>
            <View style={{ paddingBottom: 110 }}>
                {cards ? <Deudas hidden={mask} /> : <Gastos hidden={mask} />}
            </View>
        </AuthLayout>
    )
}
export default function LumiTabs({
    initialTab,
    onTabFocus,
    ...account
}: Props) {
    const id = account.session.user.id
    const [prefs, setPrefs] = useState<Preferences | null>(null)
    useEffect(() => {
        let mounted = true
        loadPreferences(id)
            .then((value) => {
                if (mounted) setPrefs(value)
            })
            .catch(() => {
                if (mounted)
                    Alert.alert(
                        'No pudimos leer tus ajustes',
                        'Vuelve a iniciar sesión para intentarlo de nuevo.',
                        [{ text: 'Cerrar sesión', onPress: account.signOut }]
                    )
            })
        return () => {
            mounted = false
        }
    }, [id])
    if (!prefs)
        return <ActivityIndicator style={{ flex: 1 }} color={c.primary} />
    async function update(change: Partial<Preferences>) {
        if (!prefs) return
        const next = { ...prefs, ...change }
        try {
            await savePreferences(id, next)
        } catch {
            throw new Error('No se pudo guardar el ajuste en este dispositivo.')
        }
        setPrefs(next)
    }
    return (
        <Tabs.Navigator
            initialRouteName={initialTab}
            backBehavior="history"
            screenListeners={({ route }) => ({
                focus: () => onTabFocus(route.name),
            })}
            tabBarActiveTintColor={c.primary}
            tabBarInactiveTintColor={c.muted}
            screenOptions={({ route }) => ({
                tabBarIcon:
                    Platform.OS === 'ios'
                        ? () => ({ sfSymbol: symbols[route.name] })
                        : undefined,
            })}
        >
            <Tabs.Screen name="gastos" options={{ title: 'Gastos' }}>
                {() => (
                    <FinanceScreen
                        key={String(prefs.hidden)}
                        hidden={prefs.hidden}
                        currency={prefs.currency}
                    />
                )}
            </Tabs.Screen>
            <Tabs.Screen name="tarjetas" options={{ title: 'Tarjetas' }}>
                {() => (
                    <FinanceScreen
                        key={String(prefs.hidden)}
                        cards
                        hidden={prefs.hidden}
                        currency={prefs.currency}
                    />
                )}
            </Tabs.Screen>
            <Tabs.Screen name="ajustes" options={{ title: 'Ajustes' }}>
                {() => (
                    <SettingsScreen
                        {...account}
                        prefs={prefs}
                        update={update}
                    />
                )}
            </Tabs.Screen>
        </Tabs.Navigator>
    )
}
