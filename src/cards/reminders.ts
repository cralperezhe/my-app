import { Alert, Platform } from 'react-native'
import type { Preferences } from '../settings/preferences'
import { banks, reminderDates } from './ledger'

let queue = Promise.resolve()
export function syncReminders(prefs?: Preferences, request = false) {
    if (Platform.OS !== 'ios') return
    queue = queue
        .then(async () => {
            const api: typeof import('expo-notifications') = require('expo-notifications')
            const scheduled = await api.getAllScheduledNotificationsAsync()
            const pending = scheduled.filter((n) =>
                n.identifier.startsWith('lumi-card-')
            )
            const wanted = new Map<string, { title: string; date: Date }>()
            const now = new Date()
            for (const bank of banks) {
                const card = prefs?.cards?.[bank]
                if (!prefs || !card) continue
                for (const key of ['payment', 'cutoff'] as const) {
                    if (!prefs[key]) continue
                    for (const date of reminderDates(
                        card[key],
                        prefs.days,
                        now
                    )) {
                        const title =
                            key === 'payment'
                                ? 'Fecha de pago'
                                : 'Fecha de corte'
                        wanted.set(
                            [
                                'lumi-card',
                                bank,
                                key,
                                date.getTime(),
                                prefs.days,
                            ].join('-'),
                            { title, date }
                        )
                    }
                }
            }
            for (const n of pending) {
                if (!wanted.delete(n.identifier))
                    await api.cancelScheduledNotificationAsync(n.identifier)
            }
            if (!wanted.size) return
            let permission = await api.getPermissionsAsync()
            if (!permission.granted && request && permission.canAskAgain)
                permission = await api.requestPermissionsAsync()
            if (!permission.granted) {
                if (request)
                    Alert.alert(
                        'Avisos desactivados',
                        'Permite las notificaciones de Lumi en Ajustes del iPhone para recibir los recordatorios.'
                    )
                return
            }
            for (const [identifier, { title, date }] of wanted) {
                const days = prefs?.days ?? 0
                const when =
                    days === 0
                        ? 'hoy'
                        : days === 1
                          ? 'mañana'
                          : 'en ' + days + ' días'
                await api.scheduleNotificationAsync({
                    identifier,
                    content: {
                        title: 'Lumi',
                        body: title + ' ' + when + '. Revisa tus tarjetas.',
                    },
                    trigger: {
                        type: api.SchedulableTriggerInputTypes.DATE,
                        date,
                    },
                })
            }
        })
        .catch(() => {
            if (request)
                Alert.alert(
                    'Revisa tus avisos',
                    'No se pudieron actualizar los recordatorios. Revisa los permisos de Lumi e inténtalo de nuevo.'
                )
        })
    return queue
}
