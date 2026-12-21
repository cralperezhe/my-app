import { serverUrl, type AuthSession } from '../auth/authService'
import { removeRecoveryKey } from '../auth/recoveryKey'
import { savePreferences, type Preferences } from './preferences'

async function request(
    token: string,
    path: string,
    method: string,
    name?: string
) {
    const origin = serverUrl(process.env.EXPO_PUBLIC_API_URL, 'me')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
        const response = await fetch(origin + path, {
            method,
            signal: controller.signal,
            headers: {
                Authorization: 'Bearer ' + token,
                'Content-Type': 'application/json',
            },
            body: name ? JSON.stringify({ name }) : undefined,
        }).catch(() => {
            throw new Error(
                'Revisa tu conexión a internet e inténtalo de nuevo.'
            )
        })
        if (response.status === 401)
            throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.')
        if (!response.ok)
            throw new Error(
                'El servidor no pudo completar la solicitud. Inténtalo más tarde.'
            )
        if (method === 'DELETE') {
            if (response.status !== 204)
                throw new Error('El servidor no confirmó la eliminación.')
            return
        }
        return await response.json().catch(() => {
            throw new Error('El servidor no confirmó la operación.')
        })
    } finally {
        clearTimeout(timeout)
    }
}

export async function renameAccount(token: string, name: string) {
    const result = await request(token, '/api/auth/me', 'PATCH', name)
    if (!result?.user?.name) throw new Error('No se pudo actualizar tu nombre.')
    return result.user.name as string
}

export async function deleteAccount({ token, user }: AuthSession) {
    await request(token, '/api/auth/me', 'DELETE')
    await Promise.allSettled([
        savePreferences(user.id, null),
        removeRecoveryKey(user.email),
    ])
}

export async function exportAccount(
    { user, token }: AuthSession,
    preferences: Preferences
) {
    const records = []
    let cursor = 0
    for (;;) {
        const page = await request(
            token,
            '/api/sync/pull?cursor=' + cursor,
            'GET'
        )
        if (!Array.isArray(page?.changes))
            throw new Error('No se pudieron leer los datos.')
        for (const change of page.changes)
            if (!change.deleted) records.push(change)
        if (!page.hasMore) break
        if (!Number.isSafeInteger(page.nextCursor) || page.nextCursor <= cursor)
            throw new Error('No se pudo completar la exportación.')
        cursor = page.nextCursor
    }
    return JSON.stringify(
        {
            profile: { id: user.id, email: user.email, name: user.name },
            preferences,
            records,
        },
        null,
        2
    )
}
