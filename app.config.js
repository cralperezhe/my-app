// El esquema OAuth se incorpora al binario solo si se configura el cliente iOS.
module.exports = ({ config }) => {
    const ios = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
    if (!ios) return config
    if (!/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(ios))
        throw new Error('EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID inválido')
    return {
        ...config,
        plugins: [
            ...config.plugins,
            [
                '@react-native-google-signin/google-signin',
                { iosUrlScheme: ios.split('.').reverse().join('.') },
            ],
        ],
    }
}
