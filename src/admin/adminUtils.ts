import { normalizeText } from '../catalog/format'
import type { ProductStatus } from '../catalog/schema'

export const STATUS_LABEL: Record<ProductStatus, string> = {
  available: 'Disponible',
  sold_out: 'Agotado',
  hidden: 'Oculto',
}

export function parsePrice(text: string): number | null {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) : null
}

/** Si la marca coincide (sin mayúsculas ni tildes) con una existente, usa la forma existente. */
export function canonicalBrand(input: string, existing: string[]): string | null {
  const trimmed = input.trim().replace(/\s+/g, ' ')
  if (!trimmed) return null
  return existing.find((b) => normalizeText(b) === normalizeText(trimmed)) ?? trimmed
}

/** Marcas usadas por los demás productos (para sugerir y unificar la escritura). */
export function otherBrands(products: { id: string; brand: string | null }[], exceptId: string | null): string[] {
  return [...new Set(products.filter((p) => p.id !== exceptId && p.brand).map((p) => p.brand!))]
}
