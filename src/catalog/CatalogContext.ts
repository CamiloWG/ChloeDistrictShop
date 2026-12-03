import { createContext, useContext } from 'react'
import type { Catalog } from './schema'

export type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; catalog: Catalog }

/** Borrador del admin mostrado "como cliente" (solo en desarrollo). */
export interface PreviewState {
  catalog: Catalog
  /** Ruta relativa ("images/x.webp") → URL de objeto para fotos aún no guardadas. */
  images: Map<string, string>
}

export interface CatalogContextValue {
  state: LoadState
  reload: () => void
  imageUrl: (src: string) => string
  preview: PreviewState | null
  setPreview: (preview: PreviewState | null) => void
}

export const CatalogContext = createContext<CatalogContextValue | null>(null)

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog debe usarse dentro de <CatalogProvider>')
  return ctx
}

/** Atajo para componentes que solo se renderizan con el catálogo listo. */
export function useReadyCatalog(): Catalog {
  const { state } = useCatalog()
  if (state.status !== 'ready') throw new Error('El catálogo aún no está listo')
  return state.catalog
}

/** Sitio público. El panel web (modo admin, SPEC §21) lee de aquí el catálogo publicado y sus fotos. */
export const PUBLIC_SITE_URL = 'https://chloedistrict.com'

export const CATALOG_BASE =
  import.meta.env.MODE === 'admin' ? `${PUBLIC_SITE_URL}/catalog/` : `${import.meta.env.BASE_URL}catalog/`
