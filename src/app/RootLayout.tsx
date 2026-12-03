import { useEffect } from 'react'
import { Link, Navigate, Outlet, ScrollRestoration, useLocation, useMatch } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import { GENERAL_MESSAGE, whatsappUrl } from '../catalog/whatsapp'
import { AnnouncementBar } from '../components/AnnouncementBar'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { GridSkeleton, MessageState } from '../components/StateViews'
import { WhatsAppFab } from '../components/WhatsAppFab'
import styles from './RootLayout.module.css'

export function RootLayout() {
  const { state, reload, preview } = useCatalog()
  const onProduct = useMatch('/p/:id')
  useHashScroll(state.status === 'ready')

  const catalog = state.status === 'ready' ? state.catalog : null

  // Panel web (SPEC §21): las páginas públicas solo se muestran en "Ver como cliente".
  if (import.meta.env.MODE === 'admin' && !preview) return <Navigate to="/admin" replace />

  return (
    <>
      <a className={styles.skip} href="#contenido">
        Saltar al contenido
      </a>
      {catalog && <AnnouncementBar messages={catalog.store.announcements} />}
      <Header />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        {state.status === 'loading' && (
          <div className="container" style={{ paddingTop: 40 }}>
            <GridSkeleton />
          </div>
        )}
        {state.status === 'error' && (
          <MessageState
            tone="error"
            title="No pudimos cargar el catálogo"
            action={
              <button type="button" className="btn btn--secondary" onClick={reload}>
                Reintentar
              </button>
            }
          >
            Revisa tu conexión e inténtalo de nuevo.
          </MessageState>
        )}
        {state.status === 'ready' && <Outlet />}
      </main>
      <Footer />
      {catalog && !onProduct && <WhatsAppFab href={whatsappUrl(catalog.store.whatsapp, GENERAL_MESSAGE)} />}
      {(import.meta.env.DEV || import.meta.env.MODE === 'admin') && preview && (
        <div className={styles.previewBar} role="status">
          <span>
            <strong>Vista previa del borrador.</strong> Así lo verán los clientes cuando lo publiques.
          </span>
          <Link to="/admin" className="btn btn--primary btn--sm">
            Volver al panel
          </Link>
        </div>
      )}
      <ScrollRestoration />
    </>
  )
}

/** Desplaza a #ancla al navegar (p. ej. "/#catalogo"), cuando el contenido ya existe. */
function useHashScroll(ready: boolean) {
  const location = useLocation()
  useEffect(() => {
    if (!ready || !location.hash) return
    const id = decodeURIComponent(location.hash.slice(1))
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }))
    return () => cancelAnimationFrame(frame)
  }, [ready, location.key, location.hash])
}
