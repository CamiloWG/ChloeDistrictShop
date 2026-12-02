// Falla el build si el código del panel /admin aparece en dist/ (SPEC §6.1, RF-14).
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'

const MARKER = 'CD_ADMIN_BUNDLE'
const DIST = new URL('../dist/', import.meta.url).pathname

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else yield path
  }
}

const offenders = []
let checked = 0
for await (const file of walk(DIST)) {
  if (!/\.(js|mjs|html|css|map)$/.test(file)) continue
  checked++
  if ((await readFile(file, 'utf8')).includes(MARKER)) offenders.push(file)
}

const htaccess = await stat(join(DIST, '.htaccess')).catch(() => null)

if (offenders.length) {
  console.error(`✖ El panel de administración se coló en el build:\n  ${offenders.join('\n  ')}`)
  process.exit(1)
}
if (!htaccess) {
  console.error('✖ Falta dist/.htaccess (debe copiarse desde public/).')
  process.exit(1)
}
console.log(`✓ check-dist: ${checked} archivos revisados, sin código del admin; .htaccess presente.`)
