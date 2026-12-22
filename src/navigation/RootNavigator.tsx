import { useRef } from 'react'
import { ActivityIndicator, Alert, Platform } from 'react-native'
import type { NavigatorScreenParams } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import WelcomeScreen from '../auth/screens/WelcomeScreen'
import LoginScreen from '../auth/screens/LoginScreen'
import RecoverAccessScreen from '../auth/screens/RecoverAccessScreen'
import RegisterScreen from '../auth/screens/RegisterScreen'
import LockScreen from '../auth/screens/LockScreen'
import type { AuthSession } from '../auth/authService'
import { useSessionLock } from '../auth/useSessionLock'
import { authColors } from '../auth/theme'
import LumiTabs, { type MainTabs } from './LumiTabs'

export type RootRoutes = {
    Welcome: undefined
    Login: { recoveredEmail: string } | undefined
    RecoverAccess: { email: string }
    Register: undefined
    Locked: undefined
    Main: NavigatorScreenParams<MainTabs> | undefined
}

const Stack = createNativeStackNavigator<RootRoutes>()

const showLegal = (kind: 'terms' | 'privacy') =>
    kind === 'terms'
        ? Alert.alert(
              'Términos de uso',
              'Lumi sirve para organizar un presupuesto personal. Tú registras los saldos, los movimientos y las fechas. La app no consulta al banco ni realiza pagos. Verifica las fechas y los importes en tu estado de cuenta. Los avisos dependen de los permisos del dispositivo. Puedes exportar tus datos o eliminar tu cuenta en Ajustes.'
          )
        : Alert.alert(
              'Aviso de privacidad',
              'Lumi usa el servidor para gestionar tu cuenta y validar tu sesión. El plan, las tarjetas y los movimientos se guardan en este dispositivo y se sincronizan con tu cuenta en el servidor de Lumi. Los ajustes de bloqueo y avisos son locales. Face ID se verifica en el iPhone. Los avisos locales no muestran importes. Al exportar, el archivo incluye información financiera y datos de tu perfil. Compártelo solo con quien elijas.'
          )

export default function RootNavigator() {
    const lock = useSessionLock()
    const lastTab = useRef<keyof MainTabs>('gastos')
    function startSession(session: AuthSession) {
        lastTab.current = 'gastos'
        lock.authenticated(session)
    }
    if (lock.status === 'loading') {
        return (
            <ActivityIndicator
                accessibilityLabel="Abriendo Lumi"
                color={authColors.primary}
                style={{ flex: 1, backgroundColor: authColors.background }}
            />
        )
    }
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: authColors.background },
            }}
        >
            {lock.status === 'locked' ? (
                <Stack.Screen
                    name="Locked"
                    options={{ gestureEnabled: false, animation: 'none' }}
                >
                    {() => (
                        <LockScreen
                            faceID={lock.faceID}
                            checking={lock.checking}
                            error={lock.error}
                            unlock={lock.unlock}
                            signOut={lock.signOut}
                        />
                    )}
                </Stack.Screen>
            ) : lock.status === 'open' ? (
                <Stack.Screen name="Main" options={{ animation: 'none' }}>
                    {() => (
                        <LumiTabs
                            expired={lock.expired}
                            initialTab={lastTab.current}
                            session={lock.session!}
                            faceID={lock.faceID}
                            setFaceID={lock.setFaceID}
                            signOut={lock.signOut}
                            onDeleted={lock.onDeleted}
                            onPrivacy={() => showLegal('privacy')}
                            onTabFocus={(tab) => {
                                lastTab.current = tab
                            }}
                        />
                    )}
                </Stack.Screen>
            ) : (
                <>
                    <Stack.Screen name="Welcome">
                        {({ navigation }) => (
                            <WelcomeScreen
                                onLogin={() => navigation.navigate('Login')}
                                onRegister={() =>
                                    navigation.navigate('Register')
                                }
                                onLegal={showLegal}
                            />
                        )}
                    </Stack.Screen>
                    <Stack.Screen name="Login">
                        {({ navigation, route }) => (
                            <LoginScreen
                                initialEmail={route.params?.recoveredEmail}
                                onRegister={() =>
                                    navigation.navigate('Register', undefined, {
                                        pop: true,
                                    })
                                }
                                onRecover={(email) =>
                                    navigation.navigate('RecoverAccess', {
                                        email,
                                    })
                                }
                                onAuthenticated={startSession}
                            />
                        )}
                    </Stack.Screen>
                    <Stack.Screen
                        name="RecoverAccess"
                        options={{
                            presentation: 'formSheet',
                            sheetAllowedDetents: [0.82, 1],
                            sheetGrabberVisible: true,
                            sheetCornerRadius: 38,
                            contentStyle: {
                                backgroundColor:
                                    Platform.OS === 'ios'
                                        ? 'transparent'
                                        : authColors.background,
                            },
                        }}
                    >
                        {({ route, navigation }) => (
                            <RecoverAccessScreen
                                initialEmail={route.params.email}
                                onClose={navigation.goBack}
                                onRecovered={(recoveredEmail) => {
                                    navigation.reset({
                                        index: 1,
                                        routes: [
                                            { name: 'Welcome' },
                                            {
                                                name: 'Login',
                                                params: { recoveredEmail },
                                            },
                                        ],
                                    })
                                    Alert.alert(
                                        'Contraseña actualizada',
                                        'Inicia sesión con tu nueva contraseña.',
                                        [{ text: 'Entendido' }]
                                    )
                                }}
                            />
                        )}
                    </Stack.Screen>
                    <Stack.Screen name="Register">
                        {({ navigation }) => (
                            <RegisterScreen
                                onLogin={() =>
                                    navigation.navigate('Login', undefined, {
                                        pop: true,
                                    })
                                }
                                onLegal={showLegal}
                                onAuthenticated={startSession}
                            />
                        )}
                    </Stack.Screen>
                </>
            )}
        </Stack.Navigator>
    )
}
