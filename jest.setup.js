jest.mock(
    'react-native-safe-area-context',
    () => require('react-native-safe-area-context/jest/mock').default
)

// El preset simula currentState con una función. La app recibe un estado de texto.
require('react-native').AppState.currentState = 'active'
