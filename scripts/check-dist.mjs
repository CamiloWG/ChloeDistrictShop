// Falla el build si el código del panel /admin aparece en dist/ (SPEC §6.1, RF-14)
// o si faltan piezas del despliegue en Cloudflare Pages (SPEC §12).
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

const headers = await stat(join(DIST, '_headers')).catch(() => null)
const productPages = await readdir(join(DIST, 'p')).catch(() => [])
// Un 404.html en la raíz desactiva el fallback de SPA de Cloudflare Pages.
const rootNotFound = await stat(join(DIST, '404.html')).catch(() => null)

if (offenders.length) {
  console.error(`✖ El panel de administración se coló en el build:\n  ${offenders.join('\n  ')}`)
  process.exit(1)
}
if (!headers) {
  console.error('✖ Falta dist/_headers (debe copiarse desde public/).')
  process.exit(1)
}
if (rootNotFound) {
  console.error('✖ dist/404.html desactivaría el fallback de SPA en Cloudflare Pages: quítalo.')
  process.exit(1)
}
if (productPages.length === 0) {
  console.error('✖ No hay páginas de producto en dist/p/ (¿corrió scripts/prerender-meta.mjs?).')
  process.exit(1)
}
console.log(`✓ check-dist: ${checked} archivos revisados, sin código del admin; _headers presente; ${productPages.length} páginas de producto.`)
