const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

/** Precio en pesos colombianos; `null` significa "Consultar precio" (SPEC RF-07). */
export function formatPrice(value: number | null): string {
  return value == null ? 'Consultar precio' : copFormatter.format(value)
}

/** Porcentaje de descuento redondeado, o null si no aplica. */
export function discountPercent(price: number | null, compareAtPrice: number | null): number | null {
  if (price == null || compareAtPrice == null || compareAtPrice <= price) return null
  return Math.round((1 - price / compareAtPrice) * 100)
}

/** Minúsculas y sin tildes, para comparar textos ("Pantalón" ≡ "pantalon"). */
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

/** "Chaqueta Acolchada Negra" → "chaqueta-acolchada-negra" */
export function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Devuelve un slug que no esté en `taken`, agregando -2, -3… si hace falta. */
export function uniqueSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken)
  const root = slugify(base) || 'producto'
  if (!used.has(root)) return root
  let n = 2
  while (used.has(`${root}-${n}`)) n++
  return `${root}-${n}`
}
