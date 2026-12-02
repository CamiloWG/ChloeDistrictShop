import { SIZES, type Catalog, type Category, type Product, type Size } from './schema'
import { normalizeText } from './format'

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Destacados' },
  { value: 'newest', label: 'Más nuevos' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
] as const

export type SortKey = (typeof SORT_OPTIONS)[number]['value']

export interface FilterState {
  q: string
  category: string | null
  brands: string[]
  sizes: Size[]
  colors: string[]
  minPrice: number | null
  maxPrice: number | null
  onlyAvailable: boolean
  sort: SortKey
}

export const DEFAULT_FILTERS: FilterState = {
  q: '',
  category: null,
  brands: [],
  sizes: [],
  colors: [],
  minPrice: null,
  maxPrice: null,
  onlyAvailable: false,
  sort: 'featured',
}

/* ───────── URL ⇄ estado (SPEC RF-06) ───────── */

const PARAM = {
  q: 'q',
  category: 'categoria',
  brands: 'marca',
  sizes: 'talla',
  colors: 'color',
  minPrice: 'min',
  maxPrice: 'max',
  onlyAvailable: 'disponibles',
  sort: 'orden',
} as const

const list = (value: string | null) =>
  value
    ? value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : []

const positiveInt = (value: string | null) => {
  if (!value) return null
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 ? n : null
}

export function parseFilters(params: URLSearchParams): FilterState {
  const sort = params.get(PARAM.sort)
  return {
    q: params.get(PARAM.q) ?? '',
    category: params.get(PARAM.category) || null,
    brands: list(params.get(PARAM.brands)),
    sizes: list(params.get(PARAM.sizes)).filter((s): s is Size => (SIZES as readonly string[]).includes(s)),
    colors: list(params.get(PARAM.colors)),
    minPrice: positiveInt(params.get(PARAM.minPrice)),
    maxPrice: positiveInt(params.get(PARAM.maxPrice)),
    onlyAvailable: params.get(PARAM.onlyAvailable) === '1',
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortKey) : 'featured',
  }
}

export function serializeFilters(state: FilterState): URLSearchParams {
  const params = new URLSearchParams()
  if (state.q.trim()) params.set(PARAM.q, state.q.trim())
  if (state.category) params.set(PARAM.category, state.category)
  if (state.brands.length) params.set(PARAM.brands, state.brands.join(','))
  if (state.sizes.length) params.set(PARAM.sizes, state.sizes.join(','))
  if (state.colors.length) params.set(PARAM.colors, state.colors.join(','))
  if (state.minPrice != null) params.set(PARAM.minPrice, String(state.minPrice))
  if (state.maxPrice != null) params.set(PARAM.maxPrice, String(state.maxPrice))
  if (state.onlyAvailable) params.set(PARAM.onlyAvailable, '1')
  if (state.sort !== 'featured') params.set(PARAM.sort, state.sort)
  return params
}

/** Número de filtros del panel activos (no cuenta búsqueda, categoría ni orden). */
export function countPanelFilters(state: FilterState): number {
  return (
    state.brands.length +
    state.sizes.length +
    state.colors.length +
    (state.minPrice != null || state.maxPrice != null ? 1 : 0) +
    (state.onlyAvailable ? 1 : 0)
  )
}

/* ───────── Visibilidad y filtrado ───────── */

/** Productos que el público puede ver: nunca `hidden`; `sold_out` solo si la tienda lo permite (RF-01). */
export function publicProducts(catalog: Catalog): Product[] {
  return catalog.products.filter(
    (p) => p.status !== 'hidden' && (catalog.store.showSoldOut || p.status !== 'sold_out'),
  )
}

export function sortedCategories(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.order - b.order)
}

function haystack(product: Product, categoryName: string): string {
  return normalizeText([product.name, product.brand ?? '', product.description, categoryName].join(' '))
}

const sameText = (a: string, b: string) => normalizeText(a) === normalizeText(b)

export function applyFilters(products: Product[], categories: Category[], state: FilterState): Product[] {
  const categoryName = new Map(categories.map((c) => [c.id, c.name]))
  const categoryOrder = new Map(categories.map((c) => [c.id, c.order]))
  const tokens = normalizeText(state.q).split(/\s+/).filter(Boolean)

  const result = products.filter((p) => {
    if (state.category && p.categoryId !== state.category) return false
    if (tokens.length) {
      const text = haystack(p, categoryName.get(p.categoryId) ?? '')
      if (!tokens.every((t) => text.includes(t))) return false
    }
    if (state.brands.length && !(p.brand && state.brands.some((b) => sameText(b, p.brand!)))) return false
    if (state.sizes.length && !state.sizes.some((s) => p.sizes.includes(s))) return false
    if (state.colors.length && !p.colors.some((c) => state.colors.some((name) => sameText(name, c.name)))) {
      return false
    }
    if (state.minPrice != null && (p.price == null || p.price < state.minPrice)) return false
    if (state.maxPrice != null && (p.price == null || p.price > state.maxPrice)) return false
    if (state.onlyAvailable && p.status !== 'available') return false
    return true
  })

  const byCatalogOrder = (a: Product, b: Product) =>
    (categoryOrder.get(a.categoryId) ?? 0) - (categoryOrder.get(b.categoryId) ?? 0) || a.order - b.order

  const comparators: Record<SortKey, (a: Product, b: Product) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || byCatalogOrder(a, b),
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt) || byCatalogOrder(a, b),
    'price-asc': (a, b) => priceCompare(a, b, 1) || byCatalogOrder(a, b),
    'price-desc': (a, b) => priceCompare(a, b, -1) || byCatalogOrder(a, b),
  }

  // Los agotados siempre van al final (RF-01); dentro de cada grupo, el orden elegido.
  return result.sort(
    (a, b) =>
      Number(a.status === 'sold_out') - Number(b.status === 'sold_out') || comparators[state.sort](a, b),
  )
}

/** Productos sin precio van al final en los órdenes por precio (RF-05). */
function priceCompare(a: Product, b: Product, direction: 1 | -1): number {
  if (a.price == null && b.price == null) return 0
  if (a.price == null) return 1
  if (b.price == null) return -1
  return (a.price - b.price) * direction
}

/* ───────── Facetas para el panel de filtros ───────── */

export interface Facets {
  brands: string[]
  sizes: Size[]
  colors: { name: string; hex: string }[]
  priceRange: { min: number; max: number } | null
}

export function buildFacets(products: Product[]): Facets {
  const brands = new Map<string, string>()
  const sizes = new Set<Size>()
  const colors = new Map<string, { name: string; hex: string }>()
  let min = Infinity
  let max = -Infinity

  for (const p of products) {
    if (p.brand) brands.set(normalizeText(p.brand), brands.get(normalizeText(p.brand)) ?? p.brand)
    p.sizes.forEach((s) => sizes.add(s))
    p.colors.forEach((c) => {
      const key = normalizeText(c.name)
      if (!colors.has(key)) colors.set(key, c)
    })
    if (p.price != null) {
      min = Math.min(min, p.price)
      max = Math.max(max, p.price)
    }
  }

  return {
    brands: [...brands.values()].sort((a, b) => a.localeCompare(b, 'es')),
    sizes: SIZES.filter((s) => sizes.has(s)),
    colors: [...colors.values()].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    priceRange: Number.isFinite(min) ? { min, max } : null,
  }
}
