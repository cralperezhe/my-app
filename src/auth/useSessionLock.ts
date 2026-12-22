import { syncReminders } from '../cards/reminders'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AppState, Platform } from 'react-native'
import { type AuthSession, revokeSession, validateSession } from './authService'
import { unlockDevice, type UnlockMethod } from './deviceUnlock'
import { readSessionToken, writeSessionToken } from './sessionStorage'

type Access =
    | { status: 'loading' | 'guest' }
    | { status: 'locked'; token: string }
    | { status: 'open'; token: string; user: AuthSession['user'] }

export function useSessionLock() {
    const [access, setAccess] = useState<Access>({ status: 'loading' })
    const [active, setActive] = useState(AppState.currentState === 'active')
    const [checking, setChecking] = useState<'device' | 'server' | null>(null)
    const [faceID, setEnabled] = useState(true)
    const [error, setError] = useState('')
    const pending = useRef(false)
    const autoPrompt = useRef(true)
    const generation = useRef(0)
    const inBackground = useRef(
        Platform.OS === 'ios' && AppState.currentState === 'background'
    )

    useEffect(() => {
        let mounted = true
        readSessionToken()
            .catch(() => null)
            .then((saved) => {
                if (!mounted) return
                setEnabled(saved?.faceID ?? true)
                setAccess(
                    saved
                        ? { status: 'locked', token: saved.token }
                        : { status: 'guest' }
                )
            })
        const subscription = AppState.addEventListener('change', (state) => {
            if (Platform.OS !== 'ios') return
            inBackground.current = state === 'background'
            setActive(state === 'active')
            if (state === 'active') return
            // El diálogo de Face ID también provoca "inactive". Solo una salida
            // real invalida el resultado pendiente y permite un nuevo intento automático.
            if (state === 'background') {
                generation.current++
                autoPrompt.current = true
                setError('')
            }
            setAccess((previous) =>
                previous.status === 'open'
                    ? { status: 'locked', token: previous.token }
                    : previous
            )
        })
        return () => {
            mounted = false
            generation.current++
            subscription.remove()
        }
    }, [])

    function authenticated(session: AuthSession) {
        autoPrompt.current = true
        setError('')
        setEnabled(true)
        setAccess(
            inBackground.current
                ? { status: 'locked', token: session.token }
                : { status: 'open', ...session }
        )
        // Si no se puede usar el llavero, la sesión solo dura mientras vive la app.
        void writeSessionToken(session.token).catch(() => {})
    }

    const endSession = useCallback(
        (expired: boolean, deletedAccount = false) => {
            if (access.status !== 'locked' && access.status !== 'open') return
            generation.current++
            setAccess({ status: 'guest' })
            setError('')
            void syncReminders()
            const deleted = writeSessionToken(null)
            const revoked =
                expired || deletedAccount
                    ? Promise.resolve()
                    : revokeSession(access.token)
            void Promise.allSettled([deleted, revoked]).then(
                ([local, remote]) => {
                    if (
                        local.status === 'rejected' &&
                        remote.status === 'rejected'
                    ) {
                        Alert.alert(
                            'Cierre de sesión incompleto',
                            'No se pudo eliminar la sesión. Comprueba tu conexión y vuelve a intentarlo.'
                        )
                    } else if (remote.status === 'rejected') {
                        Alert.alert(
                            'Sesión cerrada en este iPhone',
                            'No se pudo confirmar el cierre en el servidor.'
                        )
                    } else if (expired) {
                        Alert.alert(
                            'Tu sesión terminó',
                            'Vuelve a iniciar sesión para continuar.'
                        )
                    }
                }
            )
        },
        [access]
    )

    const unlock = useCallback(
        async (method: UnlockMethod) => {
            if (pending.current || !active || access.status !== 'locked') return
            const attempt = generation.current
            autoPrompt.current = false
            pending.current = true
            setChecking('device')
            setError('')
            try {
                const verified = !faceID || (await unlockDevice(method))
                if (!verified || attempt !== generation.current) return
                setChecking('server')
                const valid = await validateSession(access.token)
                if (attempt !== generation.current) return
                if (!valid) {
                    endSession(true)
                    return
                }
                autoPrompt.current = true
                setAccess({ status: 'open', token: access.token, user: valid })
            } catch (reason) {
                if (attempt === generation.current) {
                    setError(
                        reason instanceof Error
                            ? reason.message
                            : 'No pudimos desbloquear Lumi. Inténtalo de nuevo.'
                    )
                }
            } finally {
                pending.current = false
                setChecking(null)
            }
        },
        [access, active, endSession, faceID]
    )

    useEffect(() => {
        if (
            !checking &&
            autoPrompt.current &&
            access.status === 'locked' &&
            active
        ) {
            void unlock('face')
        }
    }, [active, access.status, checking, unlock])

    return {
        status:
            access.status === 'open' && Platform.OS === 'ios' && !active
                ? 'locked'
                : access.status,
        session: access.status === 'open' ? access : null,
        faceID,
        setFaceID: async (enabled: boolean) => {
            if (access.status !== 'open') return
            await writeSessionToken(access.token, enabled)
            setEnabled(enabled)
        },
        onDeleted: () => endSession(false, true),
        authenticated,
        unlock,
        checking,
        error,
        signOut: () => endSession(false),
        expired: () => endSession(true),
    }
}
