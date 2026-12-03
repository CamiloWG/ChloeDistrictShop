import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CATALOG_BASE, CatalogContext, type LoadState, type PreviewState } from './CatalogContext'
import { fetchCatalog } from './loadCatalog'

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [preview, setPreview] = useState<PreviewState | null>(null)

  useEffect(() => {
    // En el panel web el catálogo llega por /api/catalog y la vista previa usa el borrador.
    if (import.meta.env.MODE === 'admin') return
    const controller = new AbortController()
    fetchCatalog(controller.signal)
      .then((catalog) => setState({ status: 'ready', catalog }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Error desconocido al cargar el catálogo',
        })
      })
    return () => controller.abort()
  }, [attempt])

  const reload = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  const imageUrl = useCallback(
    (src: string) => preview?.images.get(src) ?? `${CATALOG_BASE}${src}`,
    [preview],
  )

  const value = useMemo(
    () => ({
      state: preview ? ({ status: 'ready', catalog: preview.catalog } as const) : state,
      reload,
      imageUrl,
      preview,
      setPreview,
    }),
    [state, preview, reload, imageUrl],
  )

  return <CatalogContext value={value}>{children}</CatalogContext>
}
