/// <reference types="node" />
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

const [command, ...args] = process.argv.slice(2)
const file = args[0]?.startsWith('-') ? '.env' : (args.shift() ?? '.env')

let variables: ReturnType<typeof parseEnv>
try {
    variables = parseEnv(readFileSync(file, 'utf8'))
} catch {
    console.error(`No se pudo leer ${file}. Revisa la ruta y los permisos.`)
    process.exit(1)
}

// Evita que Expo mezcle el archivo elegido con otros .env del proyecto.
const env = { ...process.env, ...variables, EXPO_NO_DOTENV: '1' }
console.log(`Entorno seleccionado: ${file}`)
const options = { env, stdio: 'inherit' } as const
const result =
    command === 'run:ios'
        ? spawnSync('npx', ['expo', 'run:ios', '--device', ...args], options)
        : spawnSync(
              process.execPath,
              [fileURLToPath(import.meta.resolve('expo/bin/cli')), 'start', ...args],
              options
          )

if (result.error) console.error(result.error.message)
process.exitCode = result.status ?? 1
