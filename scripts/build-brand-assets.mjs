// Recursos de marca con el texto convertido a trazos (SPEC §8.4).
// Uso: npm run brand:assets
// Lee los .woff de @fontsource (licencia SIL OFL 1.1) y genera:
//   docs/brand/*.svg              SVG maestros (horizontal, apilado y monograma; claro y oscuro)
//   public/favicon.svg            monograma (sin filete, para tamaños pequeños)
//   public/apple-touch-icon.png   180 px
//   public/icon-512.png           512 px
//   public/og-image.jpg           1200 × 630, vista previa al compartir el enlace
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import opentype from 'opentype.js'
import sharp from 'sharp'

const ROOT = new URL('..', import.meta.url).pathname
const loadFont = async (rel) => opentype.parse((await readFile(join(ROOT, 'node_modules', rel))).buffer)

const playfair = await loadFont('@fontsource/playfair-display/files/playfair-display-latin-900-italic.woff')
const inter = await loadFont('@fontsource/inter/files/inter-latin-600-normal.woff')

const INK = '#111111'
const BONE = '#F7F3EC'
const BRASS = '#B08A4E'
const r = (n) => Math.round(n * 100) / 100

/** Serializa un Path de opentype.js. (Path.toPathData de opentype.js 2 emite "NaN" en algunos puntos.) */
function pathData(path) {
  const n = (v) => {
    if (!Number.isFinite(v)) throw new Error(`Coordenada inválida en el trazado: ${v}`)
    return String(r(v))
  }
  return path.commands
    .map((c) => {
      switch (c.type) {
        case 'M':
        case 'L':
          return `${c.type}${n(c.x)} ${n(c.y)}`
        case 'Q':
          return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`
        case 'C':
          return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`
        case 'Z':
          return 'Z'
        default:
          throw new Error(`Comando de trazado desconocido: ${c.type}`)
      }
    })
    .join('')
}

/**
 * Texto → path SVG con tracking (en em). Devuelve la caja real de la tinta.
 * Si `spreadTo` se indica, reparte las letras para ocupar exactamente ese ancho de tinta.
 */
function text(f, str, size, { x = 0, y = 0, tracking = 0, spreadTo = null } = {}) {
  const scale = size / f.unitsPerEm
  // Glifo por carácter: el logo no necesita ligaduras y así se evita un fallo de opentype.js 2 con lookups ccmp.
  const glyphs = [...str].map((ch) => f.charToGlyph(ch))
  const advances = glyphs.map((g, i) => {
    let a = g.advanceWidth * scale
    if (i < glyphs.length - 1) a += f.getKerningValue(g, glyphs[i + 1]) * scale + tracking * size
    return a
  })
  if (spreadTo != null) {
    const first = glyphs[0].getPath(0, 0, size).getBoundingBox()
    const last = glyphs.at(-1).getPath(0, 0, size).getBoundingBox()
    const natural = advances.slice(0, -1).reduce((a, b) => a + b, 0) - first.x1 + last.x2
    const extra = (spreadTo - natural) / (glyphs.length - 1)
    for (let i = 0; i < advances.length - 1; i++) advances[i] += extra
    x -= first.x1
  }
  let cursor = x
  let d = ''
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  glyphs.forEach((g, i) => {
    const p = g.getPath(cursor, y, size)
    d += pathData(p)
    const b = p.getBoundingBox()
    if (b.x1 !== b.x2) {
      box.x1 = Math.min(box.x1, b.x1)
      box.y1 = Math.min(box.y1, b.y1)
      box.x2 = Math.max(box.x2, b.x2)
      box.y2 = Math.max(box.y2, b.y2)
    }
    cursor += advances[i]
  })
  return { d, box, width: box.x2 - box.x1, height: box.y2 - box.y1 }
}

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}" role="img" aria-label="Chloe District">` +
  (bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : '') +
  body +
  '</svg>\n'

/* ───────── Horizontal: "Chloe" | DISTRICT ───────── */
function horizontal(tone) {
  const fs = 100
  const pad = fs * 0.5
  const probe = text(playfair, 'Chloe', fs, { tracking: -0.01 })
  const chloe = text(playfair, 'Chloe', fs, { x: pad - probe.box.x1, y: pad - probe.box.y1, tracking: -0.01 })
  const centerY = (chloe.box.y1 + chloe.box.y2) / 2
  const ruleX = chloe.box.x2 + fs * 0.45
  const dSize = fs * 0.38
  const dProbe = text(inter, 'DISTRICT', dSize, { tracking: 0.42 })
  const district = text(inter, 'DISTRICT', dSize, {
    x: ruleX + fs * 0.45 - dProbe.box.x1,
    y: centerY - (dProbe.box.y1 + dProbe.box.y2) / 2,
    tracking: 0.42,
  })
  const w = district.box.x2 + pad
  const h = chloe.box.y2 + pad
  const fg = tone === 'dark' ? BONE : INK
  return svg(
    w,
    h,
    `<path fill="${fg}" d="${chloe.d}"/>` +
      `<rect x="${r(ruleX)}" y="${r(centerY - fs * 0.4)}" width="${r(fs * 0.016)}" height="${r(fs * 0.8)}" fill="${fg}" opacity=".45"/>` +
      `<path fill="${fg}" d="${district.d}"/>`,
    tone === 'dark' ? INK : null,
  )
}

/* ───────── Apilado: "Chloe" sobre DISTRICT repartido ───────── */
function stackedParts(fs, x, y) {
  const probe = text(playfair, 'Chloe', fs, { tracking: -0.01 })
  const chloe = text(playfair, 'Chloe', fs, { x: x - probe.box.x1, y: y - probe.box.y1, tracking: -0.01 })
  const dSize = fs * 0.15
  const dProbe = text(inter, 'DISTRICT', dSize)
  const inset = dSize * 0.2
  const district = text(inter, 'DISTRICT', dSize, {
    x: chloe.box.x1 + inset,
    y: chloe.box.y2 + fs * 0.1 - dProbe.box.y1,
    spreadTo: chloe.width - inset * 2,
  })
  return { chloe, district, box: { x1: chloe.box.x1, y1: chloe.box.y1, x2: chloe.box.x2, y2: district.box.y2 } }
}

function stacked(tone) {
  const fs = 200
  const pad = fs * 0.4
  const parts = stackedParts(fs, pad, pad)
  const fg = tone === 'dark' ? BONE : INK
  const accent = tone === 'dark' ? BRASS : INK
  return svg(
    parts.box.x2 + pad,
    parts.box.y2 + pad,
    `<path fill="${fg}" d="${parts.chloe.d}"/><path fill="${accent}" d="${parts.district.d}"/>`,
    tone === 'dark' ? INK : null,
  )
}

/* ───────── Monograma "CD" ───────── */
function monogram(size, { border = true } = {}) {
  const fs = size * 0.5
  const probe = text(playfair, 'CD', fs, { tracking: -0.08 })
  const cd = text(playfair, 'CD', fs, {
    x: (size - probe.width) / 2 - probe.box.x1,
    y: (size - probe.height) / 2 - probe.box.y1,
    tracking: -0.08,
  })
  const inset = size * 0.065
  return svg(
    size,
    size,
    `<rect width="${size}" height="${size}" fill="${INK}"/>` +
      (border
        ? `<rect x="${r(inset)}" y="${r(inset)}" width="${r(size - inset * 2)}" height="${r(size - inset * 2)}" fill="none" stroke="${BRASS}" stroke-width="${r(Math.max(1, size / 160))}"/>`
        : '') +
      `<path fill="${BONE}" d="${cd.d}"/>`,
  )
}

/* ───────── Imagen para compartir (Open Graph) ───────── */
function ogImage() {
  const W = 1200
  const H = 630
  const fs = 210
  const probe = stackedParts(fs, 0, 0)
  const pw = probe.box.x2 - probe.box.x1
  const ph = probe.box.y2 - probe.box.y1
  const parts = stackedParts(fs, (W - pw) / 2, (H - ph) / 2 - 24)
  const tag = 'CATÁLOGO  ·  PEDIDOS POR WHATSAPP'
  const tProbe = text(inter, tag, 19, { tracking: 0.26 })
  const tagline = text(inter, tag, 19, { x: (W - tProbe.width) / 2 - tProbe.box.x1, y: H - 86, tracking: 0.26 })
  return svg(
    W,
    H,
    `<rect x="30" y="30" width="${W - 60}" height="${H - 60}" fill="none" stroke="${BRASS}" stroke-width="1.5"/>` +
      `<path fill="${BONE}" d="${parts.chloe.d}"/><path fill="${BRASS}" d="${parts.district.d}"/>` +
      `<path fill="#B9AF9F" d="${tagline.d}"/>`,
    INK,
  )
}

/* ───────── Escritura ───────── */
const brandDir = join(ROOT, 'docs/brand')
const pub = join(ROOT, 'public')
await mkdir(brandDir, { recursive: true })

const files = {
  'docs/brand/logo-horizontal.svg': horizontal('light'),
  'docs/brand/logo-horizontal-oscuro.svg': horizontal('dark'),
  'docs/brand/logo-apilado.svg': stacked('light'),
  'docs/brand/logo-apilado-oscuro.svg': stacked('dark'),
  'docs/brand/monograma.svg': monogram(512),
  'public/favicon.svg': monogram(64, { border: false }),
}
for (const [path, content] of Object.entries(files)) await writeFile(join(ROOT, path), content)

await sharp(Buffer.from(monogram(180))).png().toFile(join(pub, 'apple-touch-icon.png'))
await sharp(Buffer.from(monogram(512))).png().toFile(join(pub, 'icon-512.png'))
await sharp(Buffer.from(ogImage())).jpeg({ quality: 88, mozjpeg: true }).toFile(join(pub, 'og-image.jpg'))

console.log(
  '✓ Recursos de marca generados:\n  ' +
    [...Object.keys(files), 'public/apple-touch-icon.png', 'public/icon-512.png', 'public/og-image.jpg'].join('\n  '),
)
