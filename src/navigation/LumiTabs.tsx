import { useFinanceSync } from '../settings/useFinanceSync'
import { localChange } from '../settings/financeSync'
import { useState, useEffect, useRef } from 'react'
import { ActivityIndicator, Platform, Alert } from 'react-native'
import { createNativeBottomTabNavigator } from '@bottom-tabs/react-navigation'
import CardsScreen from '../cards/CardsScreen'
import { banks } from '../cards/ledger'
import { syncReminders } from '../cards/reminders'
import { authColors as c } from '../auth/theme'
import ExpensesScreen from '../expenses/ExpensesScreen'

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
    expired: () => void
    initialTab: keyof MainTabs
    onTabFocus: (tab: keyof MainTabs) => void
}

export default function LumiTabs({
    expired,
    initialTab,
    onTabFocus,
    ...account
}: Props) {
    const id = account.session.user.id
    const [prefs, setPrefs] = useState<Preferences | null>(null)
    const current = useRef<Preferences | null>(null)
    const writes = useRef(Promise.resolve())
    const [editing, setEditing] = useState(false)
    const sync = useFinanceSync(
        account.session.token,
        editing ? null : prefs,
        expired,
        (expected, next) => {
            const write = writes.current.then(async () => {
                if (current.current !== expected)
                    throw new Error('El plan cambió.')
                await savePreferences(id, next)
                if (current.current !== expected) return
                current.current = next
                setPrefs(next)
                if (expected.cards !== next.cards)
                    void syncReminders(next, !expected.cards && !!next.cards)
            })
            writes.current = write.catch(() => {})
            return write
        }
    )
    useEffect(() => {
        let mounted = true
        loadPreferences(id)
            .then((value) => {
                if (mounted) {
                    current.current = value
                    setPrefs(value)
                    void syncReminders(value)
                }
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
            current.current = null
        }
    }, [id])
    if (!prefs)
        return <ActivityIndicator style={{ flex: 1 }} color={c.primary} />
    function update(change: Partial<Preferences>) {
        // Combinar con el último guardado aun si se cambia de pestaña durante una escritura.
        const write = writes.current.then(async () => {
            const previous = current.current
            if (!previous) throw new Error('No se pudieron leer los ajustes.')
            if (
                (change.plan && prefs?.plan !== previous.plan) ||
                (change.cards && prefs?.cards !== previous.cards)
            )
                throw new Error('Cambios recientes. Abre el editor de nuevo.')
            const next = localChange(previous, change)
            try {
                await savePreferences(id, next)
            } catch {
                throw new Error(
                    'No se pudo guardar el ajuste en este dispositivo.'
                )
            }
            if (!current.current) return
            current.current = next
            setPrefs(next)
            if (
                change.payment !== undefined ||
                change.cutoff !== undefined ||
                change.days !== undefined ||
                (change.cards &&
                    banks.some(
                        (bank) =>
                            previous.cards?.[bank]?.payment !==
                                next.cards?.[bank]?.payment ||
                            previous.cards?.[bank]?.cutoff !==
                                next.cards?.[bank]?.cutoff
                    ))
            )
                void syncReminders(next, true)
        })
        writes.current = write.catch(() => {})
        return write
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
                    <ExpensesScreen
                        onEditing={setEditing}
                        key={String(prefs.hidden)}
                        prefs={prefs}
                        save={(plan) => update({ plan })}
                    />
                )}
            </Tabs.Screen>
            <Tabs.Screen name="tarjetas" options={{ title: 'Tarjetas' }}>
                {() => (
                    <CardsScreen
                        onEditing={setEditing}
                        key={String(prefs.hidden)}
                        prefs={prefs}
                        save={(cards) => update({ cards })}
                    />
                )}
            </Tabs.Screen>
            <Tabs.Screen name="ajustes" options={{ title: 'Ajustes' }}>
                {() => (
                    <SettingsScreen
                        {...account}
                        prefs={prefs}
                        sync={sync}
                        update={update}
                    />
                )}
            </Tabs.Screen>
        </Tabs.Navigator>
    )
}
