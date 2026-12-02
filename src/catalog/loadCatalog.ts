import { CATALOG_BASE } from './CatalogContext'
import { catalogSchema, describeIssues } from './schema'

/** Descarga y valida public/catalog/catalog.json (SPEC §6.2). */
export async function fetchCatalog(signal?: AbortSignal) {
  const res = await fetch(`${CATALOG_BASE}catalog.json`, { cache: 'no-cache', signal })
  if (!res.ok) throw new Error(`No se pudo descargar el catálogo (HTTP ${res.status})`)
  const data: unknown = await res.json()
  const parsed = catalogSchema.safeParse(data)
  if (!parsed.success) {
    const issues = describeIssues(parsed.error, data)
    console.error('catalog.json no pasó la validación:\n' + issues.join('\n'))
    throw new Error('El catálogo tiene datos inválidos')
  }
  return parsed.data
}
