jest.mock('@react-native-google-signin/google-signin', () => ({
    GoogleSignin: { configure: jest.fn(), signIn: jest.fn() },
}))
jest.mock('../authService', () => ({ exchangeIdentity: jest.fn() }))

it('exchanges only the Google ID token for a Lumi session and handles cancellation', async () => {
    const old = { ...process.env }
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID =
        'ios.apps.googleusercontent.com'
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID =
        'web.apps.googleusercontent.com'
    try {
        const {
            GoogleSignin,
        } = require('@react-native-google-signin/google-signin')
        const { exchangeIdentity } = require('../authService')
        const { socialLogin } = require('../social')
        GoogleSignin.signIn
            .mockResolvedValueOnce({ type: 'cancelled' })
            .mockResolvedValueOnce({
                type: 'success',
                data: { idToken: 'id', serverAuthCode: 'code' },
            })
        expect(await socialLogin('Google')).toBeNull()
        expect(exchangeIdentity).not.toHaveBeenCalled()
        await socialLogin('Google')
        expect(exchangeIdentity).toHaveBeenCalledWith('google', {
            identityToken: 'id',
        })
        expect(GoogleSignin.configure).toHaveBeenCalledWith({
            iosClientId: 'ios.apps.googleusercontent.com',
            webClientId: 'web.apps.googleusercontent.com',
        })
    } finally {
        for (const key of [
            'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID',
            'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
        ]) {
            if (old[key] === undefined) delete process.env[key]
            else process.env[key] = old[key]
        }
    }
})
