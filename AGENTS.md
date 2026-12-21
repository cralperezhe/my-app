# AGENTS.md

## Stack
- Expo SDK `~58.1`, React Native `0.88.0`, React `19.3.0`, TypeScript en todo el código (`.tsx`/`.ts`)
- Entry: `index.js` registers `App` via `registerRootComponent` (Expo root)
- Main UI: `App.tsx` (app Lumi de bienestar/finanzas/diario/calendario; la app de mapa anterior está en el historial de git)
- Navegación: React Navigation con `@react-navigation/native-stack` y `@bottom-tabs/react-navigation` sobre `react-native-bottom-tabs` para conservar la barra nativa y SF Symbols en iOS.
- Liquid Glass nativo: `expo-glass-effect` (`GlassView`, `GlassContainer`, `isLiquidGlassAvailable`, `isGlassEffectAPIAvailable`); gradientes con `expo-linear-gradient`; anillos/indicadores con `react-native-svg`
- Native maps: `react-native-maps@1.29.11` (ya no se usa en UI; parche con `pnpm patch` sigue en `patches/`)
- Location: `expo-location` (no se usa en la UI de Lumi)

## Scripts (package.json)
- `pnpm start [archivo]` → `expo start` (por defecto `.env`)
- `pnpm android` → `expo run:android`
- `pnpm ios [archivo]` → `npx expo run:ios --device` (por defecto `.env`)
- `pnpm test` → `jest --runInBand`
- `pnpm web` → `expo start --web`
- Package manager: pnpm (`.npmrc` con `node-linker=hoisted`, requerido por Expo/RN con pnpm)

## Data & Architecture
- Design system Lumi en `src/lumi/`:
  - `theme.ts` — colores pastel/principal, gradientes, radios, tipografías, `colors.surfaceSolid` (fallback sólido)
  - components: `LumiBackground` (fondo degradado), `GlassSurface` (base nativa), `GlassCard`, `ScreenHeader`, `GradientButton`, `Parts` (IconBadge, StatTile, ListItem, Chip, LinearProgress), `ProgressRing`
  - `GlassSurface` verifica `isGlassEffectAPIAvailable() && isLiquidGlassAvailable()` antes de usar la API nativa (evita crash en betas iOS 26)
- Pantallas maquetadas a partir de los mockups de Lumi (Mi día, Finanzas ×4, Bienestar ×2, Diario ×2, Calendario); secciones internas por pantalla en TabView nativa embebida

## Liquid Glass (REGLA, no negociable)
- **NUNCA imitar liquid glass.** Nada de rgba translúcido, bordes fake, sombras simulando vidrio ni píldoras pseudo-glass.
- Siempre buscar el componente nativo: `GlassView`/`GlassContainer` de `expo-glass-effect` para superficies/controles; `TabView` nativa para navegación (bottom u horizontales) con liquid glass del sistema.
- Controles táctiles usan `isInteractive` para la respuesta nativa del sistema.
- Solo usar vidrio en la capa de interfaz/controles (guía de Apple *Adopting Liquid Glass*); contenido encima, nunca vidrio sobre vidrio; sin `opacity < 1` sobre glass views.
- Plataformas sin Liquid Glass (Android, iOS < 26): superficie sólida simple (`colors.surfaceSolid`), sin simulaciones.

## Permissions & Config
- iOS permissions declared in `app.json` (location; aún del periodo de la app de mapa, eliminar si no se usa)
- `app.json`: `newArchEnabled: true`, portrait, light UI, bundle id `com.sarah.example-app`.
- `prettier.config.js`: `tabWidth: 4`, `semi: false`, `singleQuote: true`, `trailingComma: "es5"`.

## Runtime behavior (gotchas)
- Nunca compilar la app ni generar builds o bundles. La usuaria siempre compila manualmente. Para verificar cambios, usar Jest y `tsc --noEmit`.
- `tsc --noEmit` debe quedar limpio antes de entregar cambios.
