# Acceso y bloqueo de Lumi

Implementación de las referencias 01, 02, 03, 05, 06 y 17. `RootNavigator` usa la pila nativa de
React Navigation para Bienvenida, Iniciar sesión y Crear cuenta. Al alternar los
formularios, vuelve a la ruta existente si ya está en la pila. Al recibir una
sesión válida, elimina el historial de acceso y abre `LumiTabs` en Gastos.

La barra nativa se integra con React Navigation mediante
`@bottom-tabs/react-navigation`. El botón Atrás recorre las pestañas visitadas.
Las pestañas activas son Gastos, Tarjetas y Ajustes. Las dos primeras reutilizan
las vistas anteriores de gastos y deudas con datos de ejemplo. El navegador
anterior se conserva en `src/navigation/LegacyTabs.tsx`.

## Ajustes

Las preferencias de moneda, quincenas, montos y avisos se guardan localmente
por cuenta y servidor. La moneda identifica los importes sin convertirlos.
Las fechas de tarjetas y la programación de notificaciones siguen pendientes.
Se puede desactivar el bloqueo con confirmación para la sesión actual. Al iniciar
sesión de nuevo con contraseña se vuelve a activar. La recuperación sigue
exigiendo Face ID.

La exportación comparte JSON con perfil, preferencias y registros sincronizados
vigentes. Editar nombre y eliminar la cuenta usan `/api/auth/me`. La eliminación
requiere confirmación y descarta la sesión tras la respuesta del servidor.

- `components/`: layout con safe areas y teclado, botones, campos, iconos SVG.
- `screens/`: bienvenida, inicio de sesión, creación de cuenta, recuperación y bloqueo.
- `theme.ts`: paleta del nuevo diseño, independiente de las pantallas anteriores.
- `validation.ts`: validación local de credenciales.
- `authService.ts`: cliente de la API de autenticación, con tiempo de espera y manejo de errores.

Si falta `.env`, copia `.env.example` a `.env` en la raíz de `my-app` y define
`EXPO_PUBLIC_API_URL` con el origen de `lumi-api`, sin `/api`.

Los dos comandos usan `.env` por defecto. Para elegir otro archivo, pasa su ruta
antes de las opciones de Expo. Por ejemplo, si creaste `.env.local` puedes usar
`pnpm start .env.local --clear` para Metro o `pnpm ios .env.local` para compilar
y elegir el dispositivo. Detén el Metro anterior antes de cambiar de entorno.
El script carga el archivo elegido sin modificar `.env` ni mezclar otros archivos.

La URL es pública; no debe contener secretos. HTTPS es obligatorio fuera de
modo desarrollo. Las pruebas usan respuestas simuladas y no envían credenciales.

El registro se abre desde **Comenzar** o **Crear cuenta**. Pide un nombre,
un correo válido, una contraseña de 10 a 200 caracteres y la aceptación de los
términos y del aviso de privacidad. Las recomendaciones de seguridad son opcionales.
La aceptación se comprueba en el dispositivo. A la API se envían nombre, correo y
contraseña. Al recibir una sesión válida se abre la app directamente, sin enviar
correos ni pedir códigos.

Si el registro falla, el formulario conserva los datos para reintentar. El mensaje
distingue entre correo en uso, errores del servidor, problemas de conexión y
tiempo de espera agotado. Si la API devuelve HTTP 503 con `reason: "dns"`, se
indica que el servidor no puede conectarse a la base de datos.

Apple/Google y
los documentos legales muestran un aviso de disponibilidad pendiente.

## Bloqueo de sesión en iOS

Al autenticarse, la app guarda el token en una entrada independiente del llavero
por servidor. Se usa [WHEN_PASSCODE_SET_THIS_DEVICE_ONLY](https://docs.expo.dev/versions/latest/sdk/securestore/#securestorewhen_passcode_set_this_device_only).
Si el llavero no permite guardarlo, el acceso solo se conserva en memoria.

Al abrir con un token guardado o al salir de la app, `useSessionLock` sustituye
las pestañas por la ruta `Locked`. Con el bloqueo activo, Face ID se solicita una sola vez al volver.
Tocar el icono permite reintentar. **Usar código del iPhone** habilita la
[alternativa del sistema](https://docs.expo.dev/versions/latest/sdk/local-authentication/).
iOS decide si intenta primero la biometría. Lumi nunca recibe el código.

Tras la comprobación local, `GET /api/auth/me` valida la sesión. Sin conexión,
la pantalla sigue bloqueada y permite reintentar. Un 401 elimina el token y
vuelve a Bienvenida. Al desbloquear, se abre la última pestaña de la sesión
en memoria o Gastos si se reinició la app. **Cerrar sesión** elimina el token
del dispositivo y solicita su revocación con `POST /api/auth/logout`.

## Recuperación con Face ID

Al crear una cuenta o iniciar sesión con Face ID configurado, la app solicita
una clave de recuperación a la API con `enableRecovery`. Guarda la clave en el
llavero de ese dispositivo con [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/).
La entrada corresponde al servidor y al correo de esa cuenta. Solo se guarda la
clave de recuperación en esta entrada. La contraseña nunca se almacena.

**¿Olvidaste tu contraseña?** abre una hoja con el correo del login. Al elegir
**Guardar con Face ID**, la app comprueba las contraseñas y solicita al llavero
que valide la identidad antes de enviar la clave y la nueva contraseña a
`POST /api/auth/recover`. Tras el cambio vuelve al login con la contraseña vacía.
La API revoca todas las sesiones y claves de recuperación de esa cuenta.

Se necesita un primer ingreso desde una versión de la app y de la API que
incluyan esta función. Las claves caducan a los 90 días y solo se conservan las
cinco últimas. Si cambia la configuración biométrica y el llavero invalida la
clave, se necesita otro dispositivo habilitado o volver a entrar con contraseña.
No se envían correos. El código del iPhone sirve para desbloquear la sesión,
pero no permite recuperar la contraseña.

## Validación

- `pnpm test`: pruebas Jest de validación, cliente HTTP e interacción de pantallas.
- `pnpm typecheck`: comprobación TypeScript de todo el proyecto.

Jest usa el preset `jest-expo` y React Native Testing Library, siguiendo
https://docs.expo.dev/develop/unit-testing/.

Queda por revisar en un iPhone el prompt de Face ID y el llavero, la comparación
visual con las capturas, el teclado, VoiceOver y el tamaño de letra ampliado.
