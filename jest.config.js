const expo = require('jest-expo/jest-preset')

module.exports = {
    preset: 'jest-expo',
    // El adaptador de pestañas y sus dependencias de color se distribuyen en ESM.
    transformIgnorePatterns: expo.transformIgnorePatterns.map((pattern) =>
        pattern.replace(
            '|@react-navigation|',
            '|@react-navigation|@bottom-tabs|color|'
        )
    ),
    setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
    testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
    collectCoverageFrom: [
        'src/{auth,navigation}/**/*.{ts,tsx}',
        '!src/**/__tests__/**',
        '!src/auth/theme.ts',
    ],
}
