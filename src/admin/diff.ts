import type { Catalog, Product } from '../catalog/schema'

export interface CatalogDiff {
  created: Product[]
  updated: Product[]
  deleted: Product[]
  categoriesChanged: boolean
  storeChanged: boolean
  total: number
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Resumen de cambios entre el catálogo guardado y el borrador (SPEC §6.3 paso 6). */
export function diffCatalog(base: Catalog, draft: Catalog): CatalogDiff {
  const before = new Map(base.products.map((p) => [p.id, p]))
  const after = new Map(draft.products.map((p) => [p.id, p]))
  const created = draft.products.filter((p) => !before.has(p.id))
  const deleted = base.products.filter((p) => !after.has(p.id))
  const updated = draft.products.filter((p) => before.has(p.id) && !same(before.get(p.id), p))
  const categoriesChanged = !same(base.categories, draft.categories)
  const storeChanged = !same(base.store, draft.store)
  return {
    created,
    updated,
    deleted,
    categoriesChanged,
    storeChanged,
    total: created.length + updated.length + deleted.length + Number(categoriesChanged) + Number(storeChanged),
  }
}

/** Rutas de imagen referenciadas por el catálogo. */
export function referencedImages(catalog: Catalog): Set<string> {
  const paths = new Set<string>()
  for (const p of catalog.products) {
    for (const img of p.images) {
      paths.add(img.src)
      paths.add(img.srcSm)
    }
  }
  return paths
}
