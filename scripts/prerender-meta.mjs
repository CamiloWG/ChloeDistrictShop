// Meta para vistas previas al compartir enlaces (WhatsApp, Facebook, X, iMessage…). SPEC §12.2.
//
// Los rastreadores de esas apps NO ejecutan JavaScript: solo leen el HTML. Por eso, después de
// `vite build`, este script:
//   1. Reescribe el bloque <!-- meta:start --> … <!-- meta:end --> de dist/index.html con URLs absolutas.
//   2. Genera dist/p/<id>.html por cada producto visible: el mismo HTML de la SPA, con título,
//      descripción e imagen del producto. Cloudflare Pages sirve /p/<id> desde p/<id>.html.
//   3. Genera dist/og/<foto>.jpg (1200 × 630) con la foto del producto y el logo.
// Todo es estático: no hay backend ni funciones en el servidor.
//
// URL del sitio: variable SITE_URL (p. ej. https://midominio.com). En builds de Cloudflare Pages
// sin SITE_URL se usa CF_PAGES_URL (la URL del deployment). En la rama de producción es obligatoria.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const ROOT = new URL('..', import.meta.url).pathname
const DIST = join(ROOT, 'dist')
const PRODUCTION_BRANCH = process.env.PRODUCTION_BRANCH ?? 'main'

const INK = '#111111'
const BRASS = '#B08A4E'

function siteUrl() {
  const explicit = process.env.SITE_URL?.trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  if (process.env.CF_PAGES === '1' && process.env.CF_PAGES_BRANCH === PRODUCTION_BRANCH) {
    console.error('✖ Falta la variable SITE_URL en el build de producción de Cloudflare Pages (p. ej. https://midominio.com).')
    process.exit(1)
  }
  const cf = process.env.CF_PAGES_URL?.trim()
  if (cf) return cf.replace(/\/+$/, '')
  console.warn('⚠ Sin SITE_URL: las meta usan rutas relativas (sirve en local; las vistas previas al compartir necesitan URL absoluta).')
  return ''
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const price = (v) => (v == null ? 'Consultar precio' : cop.format(v).replace(/\s/g, ' '))

function listJoin(items) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`
}

function metaBlock({ title, description, url, image, imageAlt }) {
  const lines = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    url && `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Chloe District" />`,
    `<meta property="og:locale" content="es_CO" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    url && `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
  ]
  return lines.filter(Boolean).join('\n    ')
}

const BLOCK = /<!-- meta:start[\s\S]*?<!-- meta:end -->/
function withMeta(html, block) {
  if (!BLOCK.test(html)) throw new Error('index.html no tiene el bloque <!-- meta:start --> … <!-- meta:end -->')
  return html.replace(BLOCK, `<!-- meta:start (generado por scripts/prerender-meta.mjs) -->\n    ${block}\n    <!-- meta:end -->`)
}

/** Imagen 1200 × 630: foto del producto a la izquierda, logo a la derecha, filete latón. */
async function productOgImage(photoPath, logo) {
  const photo = await sharp(photoPath).resize(630, 630, { fit: 'cover', position: 'attention' }).toBuffer()
  const frame = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="570" height="630"><rect x="30" y="30" width="510" height="570" fill="none" stroke="${BRASS}" stroke-width="1.5"/></svg>`,
  )
  const logoMeta = await sharp(logo).metadata()
  return sharp({ create: { width: 1200, height: 630, channels: 3, background: INK } })
    .composite([
      { input: photo, left: 0, top: 0 },
      { input: frame, left: 630, top: 0 },
      { input: logo, left: 630 + Math.round((570 - logoMeta.width) / 2), top: Math.round((630 - logoMeta.height) / 2) },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer()
}

async function main() {
  const site = siteUrl()
  const abs = (path) => `${site}${path}`
  const template = await readFile(join(DIST, 'index.html'), 'utf8')
  const catalog = JSON.parse(await readFile(join(DIST, 'catalog/catalog.json'), 'utf8'))

  const visible = catalog.products.filter(
    (p) => p.status !== 'hidden' && (catalog.store.showSoldOut || p.status !== 'sold_out'),
  )
  const categoryName = new Map(catalog.categories.map((c) => [c.id, c.name]))
  const usedCategories = [...catalog.categories]
    .sort((a, b) => a.order - b.order)
    .filter((c) => visible.some((p) => p.categoryId === c.id))
    .map((c, i) => (i === 0 ? c.name : c.name.toLowerCase()))

  // 1. Inicio
  const homeDescription = `${listJoin(usedCategories)}. Escoge tu prenda y pídela por WhatsApp.`
  await writeFile(
    join(DIST, 'index.html'),
    withMeta(
      template,
      metaBlock({
        title: 'Chloe District — Catálogo',
        description: homeDescription,
        url: site ? abs('/') : '',
        image: abs('/og-image.jpg'),
        imageAlt: 'Chloe District',
      }),
    ),
  )

  // 2 y 3. Productos
  await mkdir(join(DIST, 'p'), { recursive: true })
  await mkdir(join(DIST, 'og'), { recursive: true })
  const logo = await sharp(join(ROOT, 'docs/brand/logo-apilado-oscuro.svg'), { density: 144 })
    .resize({ width: 380 })
    .png()
    .toBuffer()

  let images = 0
  for (const p of visible) {
    const cover = p.images[0]
    let image = abs('/og-image.jpg')
    if (cover) {
      const name = cover.src.replace(/^images\//, '').replace(/\.\w+$/, '.jpg')
      await writeFile(join(DIST, 'og', name), await productOgImage(join(DIST, 'catalog', cover.src), logo))
      image = abs(`/og/${name}`)
      images++
    }
    const brand = p.brand ? ` · ${p.brand}` : ''
    const description = [
      `${p.name}${p.brand ? ` de ${p.brand}` : ''}.`,
      p.status === 'sold_out' ? 'Agotado.' : `${price(p.price)}.`,
      p.description ? p.description.slice(0, 140).trim() + (p.description.length > 140 ? '…' : '') : `${categoryName.get(p.categoryId) ?? 'Catálogo'} de Chloe District. Pide por WhatsApp.`,
    ].join(' ')
    const html = withMeta(
      template,
      metaBlock({
        title: `${p.name}${brand} — Chloe District`,
        description,
        url: site ? abs(`/p/${p.id}`) : '',
        image,
        imageAlt: cover?.alt ?? p.name,
      }),
    )
    await writeFile(join(DIST, 'p', `${p.id}.html`), html)
  }

  console.log(
    `✓ prerender-meta: inicio + ${visible.length} productos, ${images} imágenes para compartir` +
      (site ? ` (URL base ${site})` : ' (rutas relativas)'),
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
