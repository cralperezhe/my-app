import { StyleSheet, Text, View } from 'react-native'
import { authColors as c } from '../theme'
import { passwordStrength } from '../validation'

export default function PasswordStrength({ password }: { password: string }) {
    const { level, hint } = passwordStrength(password)
    return (
        <View style={s.container}>
            <View style={s.meter} accessible={false}>
                {[1, 2, 3, 4].map((index) => (
                    <View
                        key={index}
                        style={[s.bar, index <= level && s.filled]}
                    />
                ))}
            </View>
            <Text style={s.hint}>{hint}</Text>
        </View>
    )
}

const s = StyleSheet.create({
    container: { marginTop: 10, gap: 6 },
    meter: { flexDirection: 'row', gap: 6 },
    bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#DEDAF2' },
    filled: { backgroundColor: c.link },
    hint: { fontSize: 13, lineHeight: 18, color: c.muted },
})
