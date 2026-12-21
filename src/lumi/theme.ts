import { Platform } from 'react-native'

export const colors = {
    // Primarios Lumi
    primary: '#7C5CE0',
    primarySoft: '#A78BFA',
    primarySoftLavender: '#EDE6FC',
    textPrimary: '#2B2251',
    textSecondary: '#7A7290',
    textMuted: '#9A93A8',

    // Superficies liquid glass
    glass: 'rgba(255,255,255,0.62)',
    glassBorder: 'rgba(255,255,255,0.55)',
    glassCard: 'rgba(255,255,255,0.7)',
    surfaceSolid: '#FFFFFF',

    // Pastel para badges de icono
    purpleBg: '#F2E4FB',
    purpleMd: '#D4C6F7',
    lilacBg: '#E4E3FB',
    lilacRoseBg: '#EFE8F9',
    pinkBg: '#FBE3EE',
    mintBg: '#D9F6EC',
    blueBg: '#DEEBFC',
    yellowBg: '#FDF2D7',
    orangeBg: '#FDE8DA',

    // Acentos
    green: '#57C7A3',
    pink: '#F491B4',
    blue: '#7FBAF3',
    orange: '#EDBB7E',
    red: '#F37373',
    mint: '#8FE0C8',
}

// Psicología del color Lumi: cada dominio tiene acento profundo semántico
// (dinero→verde, actividad/agua→azul, emociones→rosa, mente/calendario→lavanda,
// energía/vitalidad→naranja, alertas/amor→rojo) sobre su pastel correspondiente.
export const accent = {
    mintDeep: '#2FA98C',
    blueDeep: '#4E9FF3',
    pinkDeep: '#E86FA0',
    purpleDeep: '#8B5CF6',
    yellowDeep: '#D9A23B',
    orangeDeep: '#E08A4F',
    redDeep: '#E5646B',
    greenDeep: '#3BB08F',
    // Tonos medios: misma familia que su pastel, saturación media —
    // para iconos sobre fondos pastel (armonía tonal)
    mintTone: '#5BC9A9',
    blueTone: '#79B7F0',
    indigoTone: '#9A9DF3',
    pinkTone: '#F0A9C6',
    purpleTone: '#B49CF0',
    yellowTone: '#E5B965',
    mauveTone: '#C39BDD',
}

export const gradient = {
    background: ['rgba(243,230,251,1)', 'rgba(248,224,241,1)', 'rgba(222,244,230,1)'] as const,
    primary: ['#9F7BF3', '#7C5CE0'] as const,
    primaryDeep: ['#8F6CF0', '#6a48d8'] as const,
}

export const radius = {
    card: 26,
    tile: 20,
    pill: 999,
    headerIcon: 16,
}

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
}

export const typography = {
    title: { fontSize: 28, fontWeight: '700' as const, color: colors.textPrimary },
    screenSubtitle: { fontSize: 13, color: colors.textMuted },
    cardTitle: { fontSize: 17, fontWeight: '700' as const, color: colors.textPrimary },
    big: { fontSize: 34, fontWeight: '800' as const, color: colors.textPrimary, letterSpacing: -1 },
    body: { fontSize: 14, color: colors.textPrimary },
    small: { fontSize: 11, color: colors.textMuted },
    navLabel: { fontSize: 10.5, fontWeight: '600' as const },
}

// Sombra de vidrio compartida (solo iOS la proyecta bien; Android usa elevación ligera)
export const glassShadow = Platform.select({
    ios: {
        shadowColor: '#B09AC8',
        shadowOpacity: 0.28,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
    },
    android: { elevation: 4 },
})
