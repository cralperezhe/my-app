import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import AuthIcon from './AuthIcon'
import { authColors as c } from '../theme'

export default function LumiLogo({ size = 72 }: { size?: number }) {
    return (
        <LinearGradient
            colors={['#7955ED', c.primary]}
            style={[
                s.logo,
                {
                    width: size,
                    height: size,
                    borderRadius: Math.round(size * 0.3),
                },
            ]}
            accessible
            accessibilityLabel="Lumi"
        >
            <AuthIcon
                name="sparkle"
                size={Math.round(size * 0.47)}
                color={c.surface}
            />
        </LinearGradient>
    )
}

const s = StyleSheet.create({
    logo: {
        justifyContent: 'center',
        alignItems: 'center',
        boxShadow: '0px 8px 20px #5B3FD626',
    },
})
