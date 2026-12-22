import type { SyncControl } from './useFinanceSync'
import { useRef, useState } from 'react'
import {
    Alert,
    Platform,
    Pressable,
    Share,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import AuthLayout from '../auth/components/AuthLayout'
import { AuthButton } from '../auth/components/AuthControls'
import { authColors as c } from '../auth/theme'
import type { AuthSession } from '../auth/authService'
import { SettingsGroup, SettingsRow } from './SettingsGroup'
import { deleteAccount, exportAccount, renameAccount } from './account'
import type { Preferences } from './preferences'

export type AccountActions = {
    session: AuthSession
    faceID: boolean
    setFaceID: (enabled: boolean) => Promise<void>
    onDeleted: () => void
    signOut: () => void
    onPrivacy: () => void
}
type Props = AccountActions & {
    sync?: SyncControl
    prefs: Preferences
    update: (change: Partial<Preferences>) => Promise<void>
}
const advance = (days: number) =>
    days === 0
        ? 'El mismo día'
        : days === 1
          ? '1 día antes'
          : days + ' días antes'
const period = (split: number) => '1–' + split + ' y ' + (split + 1) + '–fin'

export default function SettingsScreen({
    session,
    faceID,
    setFaceID,
    signOut,
    onDeleted,
    onPrivacy,
    prefs,
    sync,
    update,
}: Props) {
    const { user, token } = session
    const [name, setName] = useState(user.name)
    const display = name?.trim() || user.email.split('@')[0]
    const [busy, setBusy] = useState(false)
    const pending = useRef(false)
    async function run(task: () => Promise<void>) {
        if (pending.current) return
        pending.current = true
        setBusy(true)
        try {
            await task()
        } catch (error) {
            Alert.alert(
                'No se pudo completar la acción',
                error instanceof Error ? error.message : 'Inténtalo de nuevo.'
            )
        } finally {
            pending.current = false
            setBusy(false)
        }
    }
    function save(change: Partial<Preferences>) {
        void run(async () => {
            await update(change)
            if ((change.payment || change.cutoff) && !prefs.cards)
                Alert.alert(
                    'Preferencia guardada',
                    'Configura las fechas en Tarjetas para empezar a recibir avisos.'
                )
        })
    }
    function select<T extends string | number>(
        title: string,
        options: T[],
        label: (v: T) => string,
        choose: (v: T) => void
    ) {
        Alert.alert(title, undefined, [
            ...options.map((v) => ({
                text: label(v),
                onPress: () => choose(v),
            })),
            { text: 'Cancelar', style: 'cancel' },
        ])
    }
    function editProfile() {
        if (Platform.OS !== 'ios') return Alert.alert(display, user.email)
        Alert.prompt(
            'Editar nombre',
            user.email,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Guardar',
                    onPress: (value) =>
                        void run(async () => {
                            const next = value?.trim()
                            if (!next || next.length > 80)
                                throw new Error(
                                    'Usa entre 1 y 80 caracteres para tu nombre.'
                                )
                            setName(await renameAccount(token, next))
                        }),
                },
            ],
            'plain-text',
            display
        )
    }
    function toggleLock(enabled: boolean) {
        const apply = () => void run(() => setFaceID(enabled))
        if (enabled) apply()
        else
            Alert.alert(
                '¿Desactivar el bloqueo?',
                'Cualquier persona con acceso a este iPhone desbloqueado podrá abrir Lumi durante esta sesión.',
                [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                        text: 'Desactivar',
                        style: 'destructive',
                        onPress: apply,
                    },
                ]
            )
    }
    function confirmDelete() {
        Alert.alert(
            '¿Eliminar tu cuenta?',
            'Se borrarán tu cuenta y todos tus registros de Lumi. Esta acción es irreversible.',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar cuenta',
                    style: 'destructive',
                    onPress: () =>
                        void run(async () => {
                            await deleteAccount(session)
                            onDeleted()
                        }),
                },
            ]
        )
    }
    return (
        <AuthLayout>
            <View style={s.page}>
                <Text accessibilityRole="header" style={s.title}>
                    Ajustes
                </Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                        'Editar perfil de ' + display + ', ' + user.email
                    }
                    disabled={busy}
                    onPress={editProfile}
                    style={({ pressed }) => [
                        s.profile,
                        pressed && { backgroundColor: c.lavender },
                    ]}
                >
                    <View style={s.avatar}>
                        <Text style={s.initial}>
                            {Array.from(display)[0]?.toUpperCase()}
                        </Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text style={s.name}>{display}</Text>
                        <Text style={s.email}>{user.email}</Text>
                    </View>
                    <Feather name="chevron-right" size={17} color="#ADABC0" />
                </Pressable>
                <SettingsGroup title="SEGURIDAD">
                    <SettingsRow
                        first
                        title="Bloqueo con Face ID"
                        icon="face-id"
                        value={faceID}
                        disabled={busy || Platform.OS !== 'ios'}
                        onChange={toggleLock}
                    />
                    <SettingsRow
                        title="Ocultar montos al abrir"
                        icon="eye"
                        value={prefs.hidden}
                        disabled={busy}
                        onChange={(hidden) => save({ hidden })}
                    />
                </SettingsGroup>
                <SettingsGroup title="AVISOS">
                    <SettingsRow
                        first
                        title="Recordar fecha de pago"
                        icon="bell"
                        value={prefs.payment}
                        disabled={busy}
                        onChange={(payment) => save({ payment })}
                    />
                    <SettingsRow
                        title="Avisar con"
                        icon="calendar"
                        value={advance(prefs.days)}
                        disabled={busy || !(prefs.payment || prefs.cutoff)}
                        onPress={() =>
                            select(
                                'Avisar con',
                                [0, 1, 3, 5, 7],
                                advance,
                                (days) => save({ days })
                            )
                        }
                    />
                    <SettingsRow
                        title="Recordar fecha de corte"
                        icon="bell"
                        value={prefs.cutoff}
                        disabled={busy}
                        onChange={(cutoff) => save({ cutoff })}
                    />
                </SettingsGroup>
                <Text
                    style={{
                        color: c.muted,
                        fontSize: 13,
                        marginTop: 8,
                        paddingHorizontal: 6,
                    }}
                >
                    Los avisos locales llegan a las 9 a. m. según las fechas de
                    Tarjetas. Se renuevan por 12 meses al abrir Lumi.
                </Text>
                <SettingsGroup title="PREFERENCIAS">
                    <SettingsRow
                        first
                        title="Moneda"
                        icon="dollar-sign"
                        value={prefs.currency}
                        disabled={busy}
                        onPress={() =>
                            select(
                                'Moneda',
                                ['MXN', 'USD', 'EUR'],
                                String,
                                (currency) => {
                                    if (currency === prefs.currency) return
                                    if (!prefs.plan && !prefs.cards)
                                        return save({ currency })
                                    Alert.alert(
                                        '¿Cambiar la moneda?',
                                        'Los montos conservarán su valor numérico. Lumi no aplica un tipo de cambio.',
                                        [
                                            {
                                                text: 'Cancelar',
                                                style: 'cancel',
                                            },
                                            {
                                                text: 'Cambiar',
                                                onPress: () =>
                                                    save({ currency }),
                                            },
                                        ]
                                    )
                                }
                            )
                        }
                    />
                    <SettingsRow
                        title="Quincenas"
                        icon="calendar"
                        value={period(prefs.split)}
                        disabled={busy}
                        onPress={() =>
                            select('Quincenas', [14, 15, 16], period, (split) =>
                                save({ split })
                            )
                        }
                    />
                </SettingsGroup>
                {sync && (
                    <SettingsGroup title="SINCRONIZACIÓN">
                        <SettingsRow
                            first
                            icon="refresh-cw"
                            title="Sincronizar ahora"
                            value={sync.status}
                            disabled={busy || sync.busy}
                            onPress={sync.run}
                        />
                    </SettingsGroup>
                )}
                <SettingsGroup title="DATOS Y CUENTA">
                    <SettingsRow
                        first
                        title="Exportar mis datos"
                        icon="download"
                        disabled={busy}
                        onPress={() =>
                            void run(async () => {
                                const message = await exportAccount(
                                    { token, user: { ...user, name } },
                                    prefs
                                )
                                await Share.share({
                                    title: 'Mis datos de Lumi',
                                    message,
                                })
                            })
                        }
                    />
                    <SettingsRow
                        title="Aviso de privacidad"
                        icon="shield"
                        onPress={onPrivacy}
                    />
                    <SettingsRow
                        title="Eliminar cuenta"
                        icon="trash-2"
                        danger
                        disabled={busy}
                        onPress={confirmDelete}
                    />
                </SettingsGroup>
                <View style={s.logout}>
                    <AuthButton
                        variant="secondary"
                        label="Cerrar sesión"
                        disabled={busy}
                        onPress={signOut}
                        style={{ minHeight: 52 }}
                        textColor={c.primary}
                        icon={
                            <Feather
                                name="log-out"
                                size={18}
                                color={c.primary}
                            />
                        }
                    />
                </View>
            </View>
        </AuthLayout>
    )
}
const s = StyleSheet.create({
    page: { paddingBottom: 108 },
    title: {
        fontSize: 34,
        fontWeight: '700',
        letterSpacing: -0.9,
        lineHeight: 41,
        color: c.ink,
        marginBottom: 15,
    },
    profile: {
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: c.surface,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: c.line,
    },
    avatar: {
        minWidth: 52,
        minHeight: 52,
        borderRadius: 26,
        backgroundColor: c.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    initial: { color: c.surface, fontSize: 22, fontWeight: '700' },
    name: { color: c.ink, fontSize: 17, fontWeight: '600' },
    email: { color: c.muted, fontSize: 14 },
    logout: { marginTop: 22 },
})
