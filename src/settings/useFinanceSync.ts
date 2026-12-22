import { useEffect, useRef, useState } from 'react'
import { Alert } from 'react-native'
import {
    pending,
    restored,
    SyncFailure,
    SessionExpired,
    synchronize,
    type Remote,
} from './financeSync'
import type { Preferences } from './preferences'

export type SyncControl = { status: string; busy: boolean; run: () => void }
type Commit = (expected: Preferences, next: Preferences) => Promise<void>

// El guardado local nunca espera la red. Una respuesta tardía solo puede
// reemplazar la misma revisión local que inició la petición.
export function useFinanceSync(
    token: string,
    prefs: Preferences | null,
    onExpired: () => void,
    commit: Commit
): SyncControl {
    const [status, setStatus] = useState('Pendiente')
    const [busy, setBusy] = useState(false)
    const [attempt, retry] = useState(0)
    const conflict = useRef<Remote | null>(null)
    const last = useRef<Preferences | null>(null)
    useEffect(() => {
        if (!prefs || !process.env.EXPO_PUBLIC_API_URL) return

        const refresh = setInterval(() => retry((n) => n + 1), 120000)
        let active = true
        let timer: ReturnType<typeof setTimeout> | undefined
        async function run(local: Preferences) {
            setBusy(true)
            setStatus('Sincronizando…')
            try {
                const result = await synchronize(token, local, () => active)
                if (!active) return
                if (result.kind === 'conflict') {
                    if (!conflict.current)
                        Alert.alert(
                            'Hay cambios en dos dispositivos',
                            'En Ajustes, toca Sincronizar ahora para elegir una copia. Mientras tanto, tus cambios se conservan en este iPhone.'
                        )
                    conflict.current = result.remote
                    setStatus('Elegir copia')
                    return
                }
                conflict.current = null
                const next =
                    result.kind === 'download'
                        ? restored(local, result.remote)
                        : {
                              ...local,
                              sync: { version: result.version, pending: false },
                          }
                if (
                    result.kind === 'download' ||
                    pending(local) ||
                    local.sync?.version !== next.sync?.version
                ) {
                    last.current = next
                    await commit(local, next)
                }
                if (active) setStatus('Al día')
            } catch (error) {
                if (!active) return
                last.current = null
                if (error instanceof SessionExpired) {
                    onExpired()
                    return
                }
                setStatus(
                    error instanceof SyncFailure
                        ? error.message
                        : 'Pendiente · Reintentar'
                )
                if (!(error instanceof SyncFailure))
                    timer = setTimeout(() => retry((n) => n + 1), 30000)
            } finally {
                if (active) setBusy(false)
            }
        }
        if (last.current === prefs) {
            last.current = null
            setStatus('Al día')
            setBusy(false)
            return () => clearInterval(refresh)
        }
        timer = setTimeout(() => void run(prefs), pending(prefs) ? 400 : 0)
        return () => {
            active = false
            clearInterval(refresh)
            clearTimeout(timer)
        }
    }, [prefs, token, attempt])
    function manual() {
        const remote = conflict.current
        if (!remote || !prefs) {
            retry((n) => n + 1)
            return
        }
        async function choose(
            local: Preferences,
            other: Remote,
            phone: boolean
        ) {
            const next = phone
                ? { ...local, sync: { version: other.version, pending: true } }
                : restored(local, other)
            try {
                await commit(local, next)
                conflict.current = null
            } catch {
                setStatus('Pendiente · Reintentar')
            }
        }
        Alert.alert(
            'Dos copias diferentes',
            'La copia elegida reemplazará el plan, las tarjetas y los movimientos de la otra. Puedes cancelar y exportar ambas copias antes de elegir.',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Usar la cuenta',
                    onPress: () => choose(prefs, remote, false),
                },
                {
                    text: 'Usar este iPhone',
                    style: 'destructive',
                    onPress: () => choose(prefs, remote, true),
                },
            ]
        )
    }
    return {
        status: process.env.EXPO_PUBLIC_API_URL
            ? status
            : 'Falta configurar la API',
        busy,
        run: manual,
    }
}
