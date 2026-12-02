// Importación inicial de las fotos de "Chloe District/" al catálogo (SPEC §14).
// Uso: npm run import:photos            → crea o completa public/catalog/catalog.json
//      npm run import:photos -- --dry   → solo muestra lo que haría
//
// - Herramienta local (Node + sharp); no forma parte del sitio publicado.
// - Nombres y colores son descriptivos y provisionales; marca, precio y tallas quedan vacíos
//   para completarse desde /admin (D-08, P-03). No se infieren marcas de los logos.
// - Reejecutable: si catalog.json existe, conserva lo editado y solo agrega productos nuevos.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const ROOT = new URL('..', import.meta.url).pathname
const SOURCE = join(ROOT, 'Chloe District')
const OUT_DIR = join(ROOT, 'public/catalog')
const IMG_DIR = join(OUT_DIR, 'images')
const DRY = process.argv.includes('--dry')

/* Normaliza nombres con letras "decorativas" (𝐁𝐨𝐥𝐝, ᴄᴀᴘs) para compararlos con el manifiesto. */
const SMALL_CAPS = { ᴀ: 'a', ʙ: 'b', ᴄ: 'c', ᴅ: 'd', ᴇ: 'e', ғ: 'f', ɢ: 'g', ʜ: 'h', ɪ: 'i', ᴊ: 'j', ᴋ: 'k', ʟ: 'l', ᴍ: 'm', ɴ: 'n', ᴏ: 'o', ᴘ: 'p', ǫ: 'q', ʀ: 'r', ꜱ: 's', ᴛ: 't', ᴜ: 'u', ᴠ: 'v', ᴡ: 'w', ʏ: 'y', ᴢ: 'z' }
const fold = (s) =>
  [...s.normalize('NFC')].map((c) => SMALL_CAPS[c] ?? c).join('').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()

const slugify = (s) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/* ───────── Categorías (SPEC §4, D-06) ───────── */
const CATEGORIES = [
  { id: 'chaquetas', name: 'Chaquetas', order: 1 },
  { id: 'rompevientos', name: 'Rompevientos', order: 2 },
  { id: 'hoodies', name: 'Hoodies', order: 3 },
  { id: 'busos', name: 'Busos', order: 4 },
  { id: 'chalecos', name: 'Chalecos', order: 5 },
  { id: 'polos', name: 'Polos', order: 6 },
  { id: 'conjuntos-polo', name: 'Conjuntos polo', order: 7 },
  { id: 'conjuntos', name: 'Conjuntos', order: 8 },
  { id: 'accesorios', name: 'Accesorios', order: 9 },
]

/* ───────── Colores ───────── */
const C = {
  negro: ['Negro', '#141414'],
  gris: ['Gris', '#9a9a9a'],
  grisClaro: ['Gris claro', '#cfcfcf'],
  grisOscuro: ['Gris oscuro', '#3a4250'],
  blanco: ['Blanco', '#f4f2ee'],
  crema: ['Crema', '#efe3c2'],
  rojo: ['Rojo', '#b3122b'],
  azul: ['Azul', '#2340a8'],
  azulRey: ['Azul rey', '#2a55c8'],
  azulCielo: ['Azul cielo', '#9db8e0'],
  azulMarino: ['Azul marino', '#1b2a55'],
  verde: ['Verde', '#1e7a45'],
  oliva: ['Oliva', '#5c5c43'],
  beige: ['Beige', '#c8b08c'],
  camel: ['Camel', '#b9855e'],
  turquesa: ['Turquesa', '#1e9bd7'],
  cafe: ['Café', '#7a5236'],
  caqui: ['Caqui', '#9c9478'],
}

/* ───────── Manifiesto: clave normalizada → producto ───────── */
const wa = (folder, time) => `${folder}/whatsapp image 2026-12-01 at ${time}.jpeg`
const F = {
  polos: 'whatsapp unknown 2026-12-02 at 2.20.07 pm',
  rompe: 'chaqueta rompe vientos',
  cpolo: 'conjunto pantalon - camisa polo',
  conj: 'conjuntos',
  hood: 'chaqueta top quality',
  buso: 'buso cuello redondo - capota y chaqueta',
}

const MANIFEST = [
  // Chaquetas
  ['chaqueta top quality 1.jpeg', 'chaquetas', 'Chaqueta acolchada negra', [C.negro], true],
  ['chaqueta top quality 2.jpeg', 'chaquetas', 'Chaqueta acolchada con monograma', [C.grisOscuro]],
  // Rompevientos
  [wa(F.rompe, '12.32.39 pm (1)'), 'rompevientos', 'Rompevientos rojo con logo en la espalda', [C.rojo], true],
  [wa(F.rompe, '12.32.39 pm (2)'), 'rompevientos', 'Rompevientos monograma gris', [C.grisOscuro]],
  [wa(F.rompe, '12.32.39 pm (3)'), 'rompevientos', 'Rompevientos monograma camel', [C.camel]],
  [wa(F.rompe, '12.32.39 pm'), 'rompevientos', 'Rompevientos negro con logo en la espalda', [C.negro]],
  [wa(F.rompe, '12.32.40 pm (1)'), 'rompevientos', 'Rompevientos de cuadros', [C.cafe]],
  [wa(F.rompe, '12.32.40 pm (2)'), 'rompevientos', 'Rompevientos negro con franja roja', [C.negro]],
  [wa(F.rompe, '12.32.40 pm'), 'rompevientos', 'Rompevientos monograma azul oscuro', [C.azulMarino]],
  // Hoodies
  [wa(F.hood, '12.32.28 pm (1)'), 'hoodies', 'Hoodie crema con letras góticas', [C.crema]],
  [wa(F.hood, '12.32.28 pm (2)'), 'hoodies', 'Hoodie con estampado repetido', [C.negro, C.rojo]],
  [wa(F.hood, '12.32.28 pm (3)'), 'hoodies', 'Hoodie con logo frontal', [C.negro, C.crema]],
  [wa(F.hood, '12.32.28 pm'), 'hoodies', 'Hoodie negro con pedrería', [C.negro]],
  [wa(F.hood, '12.32.29 pm (1)'), 'hoodies', 'Hoodie negro con calavera de pedrería', [C.negro]],
  [wa(F.hood, '12.32.29 pm (2)'), 'hoodies', 'Hoodie negro con cruces', [C.negro]],
  [wa(F.hood, '12.32.29 pm (3)'), 'hoodies', 'Hoodie con letras de pedrería', [C.azulMarino, C.crema]],
  [wa(F.hood, '12.32.29 pm'), 'hoodies', 'Hoodie con logo de herradura', [C.rojo, C.azulRey]],
  [wa(F.hood, '12.32.30 pm'), 'hoodies', 'Hoodie blanco con franjas negras', [C.blanco]],
  // Busos
  [wa(F.buso, '12.32.30 pm (1)'), 'busos', 'Buso cuello redondo con logo', [C.negro, C.gris]],
  [wa(F.buso, '12.32.30 pm (2)'), 'busos', 'Chaqueta deportiva azul cielo', [C.azulCielo]],
  [wa(F.buso, '12.32.30 pm'), 'busos', 'Buso con letras arqueadas', [C.negro, C.blanco, C.oliva]],
  [wa(F.buso, '12.32.31 pm (1)'), 'busos', 'Buso monograma con bolsillo', [C.camel, C.grisOscuro, C.blanco]],
  [wa(F.buso, '12.32.31 pm (2)'), 'busos', 'Buso con franja en el pecho', [C.grisClaro, C.verde, C.azulCielo]],
  [wa(F.buso, '12.32.31 pm (3)'), 'busos', 'Buso gris con cuello polo', [C.grisClaro]],
  [wa(F.buso, '12.32.31 pm (4)'), 'busos', 'Buso con logo en letra cursiva', [C.negro, C.gris]],
  [wa(F.buso, '12.32.31 pm'), 'busos', 'Buso con mangas en bloque de color', [C.negro, C.azulRey]],
  [wa(F.buso, '12.32.32 pm (1)'), 'busos', 'Chaqueta deportiva con cinta en las mangas', [C.azulMarino, C.caqui, C.negro]],
  [wa(F.buso, '12.32.32 pm (2)'), 'busos', 'Buso con dinosaurio bordado', [C.gris, C.negro, C.blanco]],
  [wa(F.buso, '12.32.32 pm'), 'busos', 'Chaqueta deportiva con franjas', [C.verde, C.azulMarino, C.rojo, C.negro], true],
  // Chalecos
  ['chaleco 1.jpeg', 'chalecos', 'Chaleco acolchado negro con parche', [C.negro]],
  ['chaleco 2.jpeg', 'chalecos', 'Chaleco acolchado negro', [C.negro]],
  ['chaleco 3.jpeg', 'chalecos', 'Chaleco acolchado hexagonal', [C.negro, C.oliva], true],
  // Polos
  [wa(F.polos, '12.32.38 pm (1)'), 'polos', 'Polo monograma con cuello en contraste', [C.rojo, C.negro, C.azul], true],
  [wa(F.polos, '12.32.38 pm (2)'), 'polos', 'Polo estampado con cuello blanco', [C.verde, C.grisOscuro, C.azul]],
  [wa(F.polos, '12.32.38 pm (3)'), 'polos', 'Polo estampado geométrico', [C.azulCielo, C.negro, C.verde, C.rojo]],
  [wa(F.polos, '12.32.38 pm'), 'polos', 'Polo de cuadros', [C.turquesa, C.beige]],
  // Conjuntos polo
  [wa(F.cpolo, '12.32.25 pm (1)'), 'conjuntos-polo', 'Conjunto polo y pantalón monograma azul', [C.azul], true],
  [wa(F.cpolo, '12.32.25 pm'), 'conjuntos-polo', 'Conjunto polo y pantalón monograma negro', [C.negro]],
  [wa(F.cpolo, '12.32.26 pm (1)'), 'conjuntos-polo', 'Conjunto polo y pantalón de cuadros beige', [C.beige]],
  [wa(F.cpolo, '12.32.26 pm (2)'), 'conjuntos-polo', 'Conjunto polo y pantalón de cuadros turquesa', [C.turquesa]],
  [wa(F.cpolo, '12.32.26 pm (3)'), 'conjuntos-polo', 'Conjunto polo y pantalón estampado azul', [C.azulRey]],
  [wa(F.cpolo, '12.32.26 pm (4)'), 'conjuntos-polo', 'Conjunto polo y pantalón estampado verde', [C.verde]],
  [wa(F.cpolo, '12.32.26 pm'), 'conjuntos-polo', 'Conjunto polo y pantalón estampado rojo', [C.rojo]],
  // Conjuntos (camiseta + short)
  [wa(F.conj, '12.32.32 pm'), 'conjuntos', 'Conjunto camiseta gris y short negro', [C.gris, C.negro]],
  [wa(F.conj, '12.32.33 pm (1)'), 'conjuntos', 'Conjunto con logo repetido', [C.grisClaro, C.negro]],
  [wa(F.conj, '12.32.33 pm (2)'), 'conjuntos', 'Conjunto camiseta blanca y short negro', [C.blanco, C.negro]],
  [wa(F.conj, '12.32.33 pm (3)'), 'conjuntos', 'Conjunto negro con cruces', [C.negro]],
  [wa(F.conj, '12.32.33 pm (4)'), 'conjuntos', 'Conjunto camiseta estampada y short gris', [C.negro, C.gris]],
  [wa(F.conj, '12.32.33 pm'), 'conjuntos', 'Conjunto monograma gris oscuro', [C.grisOscuro]],
  [wa(F.conj, '12.32.34 pm (1)'), 'conjuntos', 'Conjunto rojo camiseta y short', [C.rojo]],
  [wa(F.conj, '12.32.34 pm (2)'), 'conjuntos', 'Conjunto monograma camel', [C.camel]],
  [wa(F.conj, '12.32.34 pm (3)'), 'conjuntos', 'Conjunto negro con estampado y tachas', [C.negro]],
  [wa(F.conj, '12.32.34 pm (4)'), 'conjuntos', 'Conjunto negro con logo', [C.negro]],
  [wa(F.conj, '12.32.34 pm'), 'conjuntos', 'Conjunto camiseta negra y short gris', [C.negro, C.gris]],
  [wa(F.conj, '12.32.35 pm (1)'), 'conjuntos', 'Conjunto negro con parche rojo', [C.negro]],
  [wa(F.conj, '12.32.35 pm'), 'conjuntos', 'Conjunto negro con logo en caja', [C.negro]],
]

/* Excluidas (D-07): fotos de proveedor y pieza promocional. */
const EXCLUDED = new Set([
  'globo supreme.jpeg',
  wa(F.conj, '12.32.35 pm (2)'),
  wa(F.conj, '12.32.35 pm (3)'),
  wa(F.conj, '12.32.35 pm (4)'),
  wa(F.conj, '12.32.36 pm'),
  wa(F.conj, '12.32.36 pm (1)'),
  wa(F.conj, '12.32.36 pm (2)'),
  wa(F.conj, '12.32.36 pm (3)'),
  wa(F.conj, '12.32.36 pm (4)'),
])

async function listSources() {
  const files = new Map()
  for (const entry of await readdir(SOURCE, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      for (const f of await readdir(join(SOURCE, entry.name))) {
        if (/\.jpe?g$/i.test(f)) files.set(`${fold(entry.name)}/${fold(f)}`, join(SOURCE, entry.name, f))
      }
    } else if (/\.jpe?g$/i.test(entry.name)) {
      files.set(fold(entry.name), join(SOURCE, entry.name))
    }
  }
  return files
}

async function optimize(path, id) {
  const input = await readFile(path)
  const big = await sharp(input).rotate().resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
  const small = await sharp(input).rotate().resize(480, 480, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
  const hash = createHash('sha256').update(big.data).digest('hex').slice(0, 8)
  const src = `images/${id}-${hash}.webp`
  const srcSm = `images/${id}-${hash}-sm.webp`
  if (!DRY) {
    await writeFile(join(OUT_DIR, src), big.data)
    await writeFile(join(OUT_DIR, srcSm), small)
  }
  return { src, srcSm, width: big.info.width, height: big.info.height, bytes: big.data.length + small.length }
}

async function main() {
  const sources = await listSources()
  const known = new Set([...MANIFEST.map((m) => m[0]), ...EXCLUDED])
  const unknown = [...sources.keys()].filter((k) => !known.has(k))
  const missing = MANIFEST.filter((m) => !sources.has(m[0])).map((m) => m[0])
  if (missing.length) {
    console.error('✖ Fotos del manifiesto que no existen en "Chloe District/":\n  ' + missing.join('\n  '))
    process.exit(1)
  }
  if (unknown.length) console.warn('⚠ Fotos nuevas sin entrada en el manifiesto (se ignoran):\n  ' + unknown.join('\n  '))

  let catalog
  try {
    catalog = JSON.parse(await readFile(join(OUT_DIR, 'catalog.json'), 'utf8'))
    console.log(`catalog.json existente: ${catalog.products.length} productos (se conservan).`)
  } catch {
    catalog = {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      store: {
        name: 'Chloe District',
        currency: 'COP',
        whatsapp: null,
        instagram: null,
        announcements: ['Nueva colección disponible', 'Pedidos por WhatsApp', 'Chloe District'],
        showSoldOut: true,
      },
      categories: CATEGORIES,
      products: [],
    }
  }

  if (!DRY) await mkdir(IMG_DIR, { recursive: true })
  const createdAt = new Date().toISOString()
  const ids = new Set(catalog.products.map((p) => p.id))
  const orderByCategory = new Map()
  let added = 0
  let bytes = 0

  for (const [key, categoryId, name, colors, featured = false] of MANIFEST) {
    const id = slugify(name)
    const order = (orderByCategory.get(categoryId) ?? 0) + 1
    orderByCategory.set(categoryId, order)
    if (ids.has(id)) continue
    const img = await optimize(sources.get(key), id)
    bytes += img.bytes
    catalog.products.push({
      id,
      name,
      brand: null,
      categoryId,
      price: null,
      compareAtPrice: null,
      description: '',
      images: [{ src: img.src, srcSm: img.srcSm, alt: name, width: img.width, height: img.height }],
      sizes: [],
      colors: colors.map(([n, hex]) => ({ name: n, hex })),
      badge: null,
      status: 'available',
      featured,
      createdAt,
      order,
    })
    ids.add(id)
    added++
    process.stdout.write(`  + ${id}\n`)
  }

  catalog.updatedAt = new Date().toISOString()
  if (!DRY) await writeFile(join(OUT_DIR, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
  console.log(
    `${DRY ? '[simulación] ' : ''}✓ ${added} productos agregados (${catalog.products.length} en total), ` +
      `${(bytes / 1024 / 1024).toFixed(1)} MB de imágenes, ${EXCLUDED.size} fotos excluidas.`,
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
