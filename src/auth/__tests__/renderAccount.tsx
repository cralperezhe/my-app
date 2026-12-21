import type { ReactElement } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { render } from '@testing-library/react-native'

const Stack = createNativeStackNavigator()

export function renderAccount(element: ReactElement) {
    return render(
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Account">{() => element}</Stack.Screen>
            </Stack.Navigator>
        </NavigationContainer>
    )
}
