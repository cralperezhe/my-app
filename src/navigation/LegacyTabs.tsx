import { useState, type ComponentProps } from 'react'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
    createNativeBottomTabNavigator,
    type NativeBottomTabScreenProps,
} from '@bottom-tabs/react-navigation'
import LumiBackground from '../lumi/components/LumiBackground'
import ScreenHeader from '../lumi/components/ScreenHeader'
import GlassCard from '../lumi/components/GlassCard'
import PillTabs from '../lumi/components/PillTabs'
import MiDia from '../lumi/screens/MiDia'
import Finanzas from '../lumi/screens/Finanzas'
import Calendario from '../lumi/screens/Calendario'
import { colors } from '../lumi/theme'

export type MainTabs = {
    midia: undefined
    finanzas: undefined
    bienestar: undefined
    diario: undefined
    calendario: { eventId?: string } | undefined
}

const Tabs = createNativeBottomTabNavigator<MainTabs>()
const symbols = {
    midia: 'sun.max',
    finanzas: 'creditcard',
    bienestar: 'heart',
    diario: 'book',
    calendario: 'calendar',
} as const

const SCREENS: Record<
    keyof MainTabs,
    {
        icon: ComponentProps<typeof ScreenHeader>['icon']
        bg: string
        title: string
        subtitle: string
        tabs: string[]
    }
> = {
    midia: {
        icon: 'white-balance-sunny',
        bg: colors.purpleBg,
        title: 'Mi día',
        subtitle: 'Miércoles, 17 de abril',
        tabs: [],
    },
    finanzas: {
        icon: 'wallet-outline',
        bg: colors.mintBg,
        title: 'Finanzas',
        subtitle: 'Tu dinero, en equilibrio',
        tabs: ['Resumen', 'Gastos', 'Presupuestos', 'Deudas'],
    },
    bienestar: {
        icon: 'heart-outline',
        bg: colors.pinkBg,
        title: 'Bienestar',
        subtitle: 'Tu cuerpo y tu mente, en armonía',
        tabs: ['Resumen', 'Salud', 'Alimentación', 'Ejercicio'],
    },
    diario: {
        icon: 'book-open-variant',
        bg: colors.blueBg,
        title: 'Diario',
        subtitle: 'Un espacio para volver a ti',
        tabs: ['Entradas', 'Inspiración', 'Notas'],
    },
    calendario: {
        icon: 'calendar-month-outline',
        bg: colors.yellowBg,
        title: 'Calendario',
        subtitle: 'Tus planes, en equilibrio',
        tabs: ['Calendario', 'Tareas', 'Recordatorios'],
    },
}

// Subtítulo por sección (mockup: cambia en cada pestaña de Finanzas)
const SECTION_SUBTITLES: Record<string, string> = {
    'finanzas:Resumen': 'Tu dinero, en equilibrio',
    'finanzas:Gastos': 'Cada gasto, más claro',
    'finanzas:Presupuestos': 'Dale un propósito a tu dinero',
    'finanzas:Deudas': 'Un paso más hacia tu tranquilidad',
}

export default function LegacyTabs({
    initialTab,
    onTabFocus,
}: {
    initialTab: keyof MainTabs
    onTabFocus: (tab: keyof MainTabs) => void
}) {
    return (
        <Tabs.Navigator
            initialRouteName={initialTab}
            screenListeners={({ route }) => ({
                focus: () => onTabFocus(route.name),
            })}
            backBehavior="history"
            sidebarAdaptable
            minimizeBehavior="onScrollDown"
            hapticFeedbackEnabled
            tabBarActiveTintColor={colors.primary}
            screenOptions={({ route }) => ({
                title: SCREENS[route.name].title,
                tabBarIcon:
                    Platform.OS === 'ios'
                        ? () => ({ sfSymbol: symbols[route.name] })
                        : undefined,
            })}
        >
            <Tabs.Screen name="midia" component={LumiScreen} />
            <Tabs.Screen name="finanzas" component={LumiScreen} />
            <Tabs.Screen name="bienestar" component={LumiScreen} />
            <Tabs.Screen name="diario" component={LumiScreen} />
            <Tabs.Screen name="calendario" component={LumiScreen} />
        </Tabs.Navigator>
    )
}

function LumiScreen({
    route,
    navigation,
}: NativeBottomTabScreenProps<MainTabs>) {
    const insets = useSafeAreaInsets()
    const screenKey = route.name
    const screen = SCREENS[screenKey]
    const [section, onSection] = useState(screen.tabs[0] ?? '')

    // Pantallas completas (con su header interno)
    if (screenKey === 'midia') {
        return (
            <LumiBackground>
                <ScrollView
                    contentContainerStyle={{
                        paddingTop: insets.top + 8,
                        paddingBottom: Platform.OS === 'ios' ? 110 : 24,
                        paddingHorizontal: 20,
                    }}
                    showsVerticalScrollIndicator={false}
                >
                    <MiDia
                        onNavigateArea={(area) => navigation.jumpTo(area)}
                        onOpenEvent={(eventId) =>
                            navigation.navigate('calendario', { eventId })
                        }
                    />
                </ScrollView>
            </LumiBackground>
        )
    }

    if (screenKey === 'calendario') {
        return (
            <LumiBackground>
                <View
                    style={{
                        flex: 1,
                        paddingTop: insets.top + 8,
                        paddingHorizontal: 20,
                        paddingBottom: Platform.OS === 'ios' ? 110 : 24,
                    }}
                >
                    <Calendario
                        section={section}
                        onSection={onSection}
                        pendingEventId={route.params?.eventId ?? null}
                        onEventShown={() =>
                            navigation.setParams({ eventId: undefined })
                        }
                    />
                </View>
            </LumiBackground>
        )
    }

    return (
        <LumiBackground>
            <View
                style={{
                    flex: 1,
                    paddingTop: insets.top + 8,
                    paddingHorizontal: 20,
                    paddingBottom: Platform.OS === 'ios' ? 110 : 24,
                    gap: 12,
                }}
            >
                <ScreenHeader
                    icon={screen.icon}
                    iconBg={screen.bg}
                    title={screen.title}
                    subtitle={
                        SECTION_SUBTITLES[`${screenKey}:${section}`] ??
                        screen.subtitle
                    }
                />
                {screenKey === 'finanzas' ? (
                    <Finanzas section={section} onSection={onSection} />
                ) : !!screen.tabs.length ? (
                    <View style={{ gap: 14, flex: 1 }}>
                        <PillTabs
                            tabs={screen.tabs}
                            value={section}
                            onChange={onSection}
                        />
                        <ScrollView
                            contentContainerStyle={{
                                paddingBottom: 24,
                                gap: 14,
                            }}
                            showsVerticalScrollIndicator={false}
                        >
                            <GlassCard>
                                <Text style={placeholderStyles.title}>
                                    {screen.title} · {section}
                                </Text>
                                <Text style={placeholderStyles.hint}>
                                    Maquetado pendiente — componentes listos en
                                    src/lumi/components
                                </Text>
                            </GlassCard>
                        </ScrollView>
                    </View>
                ) : (
                    <ScrollView
                        contentContainerStyle={{ paddingTop: 4, gap: 12 }}
                        showsVerticalScrollIndicator={false}
                    >
                        <GlassCard>
                            <Text style={placeholderStyles.title}>
                                {screen.title}
                            </Text>
                            <Text style={placeholderStyles.hint}>
                                Maquetado pendiente — componentes listos en
                                src/lumi/components
                            </Text>
                        </GlassCard>
                    </ScrollView>
                )}
            </View>
        </LumiBackground>
    )
}

const placeholderStyles = StyleSheet.create({
    title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    hint: { marginTop: 6, fontSize: 13, color: colors.textMuted },
})
