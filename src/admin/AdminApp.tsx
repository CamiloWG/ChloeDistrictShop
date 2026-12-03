import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import { catalogSchema, describeIssues } from '../catalog/schema'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import styles from './admin.module.css'
import { getSession, WEB_ADMIN } from './api'
import { CategoriesPanel } from './CategoriesPanel'
import { diffCatalog } from './diff'
import { readPackage } from './pkg'
import { ProductEditor } from './ProductEditor'
import { ProductList } from './ProductList'
import { SaveDialog } from './SaveDialog'
import { SettingsPanel } from './SettingsPanel'
import { discardDraft, initAdmin, isDirty, replaceDraft, restorePendingDraft, useAdmin } from './store'
import { ToastProvider } from './toast'
import { useToast } from './toastContext'

/** Marca que scripts/check-dist.mjs busca en dist/: si aparece, el build falla (SPEC §6.1). */
export const CD_ADMIN_BUNDLE = 'CD_ADMIN_BUNDLE'

export function AdminApp() {
  return (
    <ToastProvider>
      <AdminShell />
    </ToastProvider>
  )
}

function AdminShell() {
  const admin = useAdmin()
  const { setPreview } = useCatalog()
  const navigate = useNavigate()
  const toast = useToast()
  const [saveOpen, setSaveOpen] = useState(false)
  const importInput = useRef<HTMLInputElement>(null)

  const [sessionEmail, setSessionEmail] = useState<string | null>(null)

  // Panel web: quién está conectado (la identidad la verifica el Worker con Cloudflare Access).
  useEffect(() => {
    if (!WEB_ADMIN) return
    getSession()
      .then((s) => setSessionEmail(s.email))
      .catch(() => setSessionEmail(null))
  }, [])

  useEffect(() => {
    setPreview(null)
    void initAdmin()
  }, [setPreview])

  const dirty = isDirty(admin)
  const diff = useMemo(
    () => (admin.base && admin.draft ? diffCatalog(admin.base, admin.draft) : null),
    [admin.base, admin.draft],
  )

  const previewAsClient = () => {
    if (!admin.draft) return
    setPreview({ catalog: admin.draft, images: admin.objectUrls })
    navigate('/')
  }

  const onImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const { data, images } = await readPackage(file)
      const parsed = catalogSchema.safeParse(data)
      if (!parsed.success) {
        const issues = describeIssues(parsed.error, data)
        toast(`El archivo tiene ${issues.length} error(es): ${issues[0]}`)
        return
      }
      if (dirty && !window.confirm('Importar reemplaza el borrador actual. ¿Continuar?')) return
      replaceDraft(parsed.data, images)
      toast(`Importado: ${parsed.data.products.length} productos, ${images.size} fotos`)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo leer el archivo')
    } finally {
      if (importInput.current) importInput.current.value = ''
    }
  }

  if (admin.status === 'error') {
    return (
      <div className={styles.admin} data-admin={CD_ADMIN_BUNDLE}>
        <div className={styles.main}>
          <div className={styles.errorBox} role="alert">
            {WEB_ADMIN ? 'No se pudo cargar el catálogo desde GitHub' : <>No se pudo cargar <code>public/catalog/catalog.json</code></>}: {admin.error}
            <div style={{ marginTop: 12 }}>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => initAdmin(true)}>
                Reintentar
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (admin.status !== 'ready' || !admin.draft) {
    return (
      <div className={styles.admin} data-admin={CD_ADMIN_BUNDLE}>
        <p className={styles.main}>Cargando catálogo…</p>
      </div>
    )
  }

  return (
    <div className={styles.admin} data-admin={CD_ADMIN_BUNDLE}>
      <title>Panel del catálogo — Chloe District</title>
      <header className={styles.top}>
        <Link to="/admin" className={styles.brand}>
          <Logo variant="monogram" />
          <span>Panel del catálogo</span>
        </Link>
        <span
          className={styles.devTag}
          title={
            WEB_ADMIN
              ? 'Panel web protegido con Cloudflare Access (SPEC §21)'
              : 'Este panel no se publica: solo existe con npm run admin'
          }
        >
          {WEB_ADMIN ? 'Panel web' : 'Solo local'}
        </span>
        {WEB_ADMIN && sessionEmail && (
          <span className={styles.session}>
            {sessionEmail} · <a href="/cdn-cgi/access/logout">Salir</a>
          </span>
        )}
        <span className={styles.status} data-dirty={dirty || undefined} role="status">
          {dirty ? `Borrador · ${diff?.total || 'fotos'} cambio${diff?.total === 1 ? '' : 's'} sin guardar` : 'Todo guardado'}
        </span>
        <div className={styles.topActions}>
          <button type="button" className="btn btn--outline btn--sm" onClick={previewAsClient}>
            <Icon name="eye" /> Ver como cliente
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => importInput.current?.click()}>
            <Icon name="upload" /> Importar
          </button>
          <input
            ref={importInput}
            type="file"
            accept=".zip,.json,application/zip,application/json"
            hidden
            onChange={(e) => onImport(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn btn--outline btn--sm"
            disabled={!dirty}
            onClick={() => {
              if (window.confirm('¿Descartar todos los cambios sin guardar?')) void discardDraft()
            }}
          >
            Descartar
          </button>
          <button type="button" className="btn btn--primary btn--sm" disabled={!dirty} onClick={() => setSaveOpen(true)}>
            <Icon name="save" /> Guardar cambios
          </button>
        </div>
      </header>

      <nav className={styles.tabs} aria-label="Secciones del panel">
        <NavLink to="/admin" end className={styles.tab}>
          Productos <small>{admin.draft.products.length}</small>
        </NavLink>
        <NavLink to="/admin/categorias" className={styles.tab}>
          Categorías <small>{admin.draft.categories.length}</small>
        </NavLink>
        <NavLink to="/admin/ajustes" className={styles.tab}>
          Ajustes de tienda
        </NavLink>
      </nav>

      <div className={styles.wrapBanner}>
        {admin.pendingDraft && (
          <div className={styles.banner} role="alert">
            <p>
              Hay un borrador sin guardar del {new Date(admin.pendingDraft.savedAt).toLocaleString('es-CO')}.
              {admin.pendingDraft.stale && ' Ojo: el catálogo del proyecto cambió desde entonces; si lo restauras, revisa antes de guardar.'}
            </p>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => void restorePendingDraft()}>
              Restaurar borrador
            </button>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => void discardDraft()}>
              Descartarlo
            </button>
          </div>
        )}
        {admin.storageWarning && (
          <div className={styles.banner} data-tone="warn" role="alert">
            <p>{admin.storageWarning}</p>
          </div>
        )}
      </div>

      <main className={styles.main}>
        <Routes>
          <Route index element={<ProductList />} />
          <Route path="producto/nuevo" element={<ProductEditor />} />
          <Route path="producto/:id" element={<ProductEditor />} />
          <Route path="categorias" element={<CategoriesPanel />} />
          <Route path="ajustes" element={<SettingsPanel />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>

      <SaveDialog open={saveOpen} onClose={() => setSaveOpen(false)} />
    </div>
  )
}
