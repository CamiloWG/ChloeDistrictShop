import { useEffect, useMemo, useRef, useState } from 'react'
import { useCatalog } from '../catalog/CatalogContext'
import { catalogSchema, describeIssues, type Catalog } from '../catalog/schema'
import { Icon } from '../components/Icon'
import styles from './admin.module.css'
import { ApiError, publishCatalog, WEB_ADMIN } from './api'
import { diffCatalog } from './diff'
import { fsAccessSupported, getCatalogDirectory, listOrphans, readDiskUpdatedAt, writeToProject } from './fsAccess'
import { downloadJson, downloadZip } from './pkg'
import { initAdmin, markSaved, useAdmin } from './store'

type Phase =
  | { kind: 'choose' }
  | { kind: 'busy'; message: string }
  | { kind: 'confirm-disk'; dir: FileSystemDirectoryHandle; conflict: boolean; orphans: string[] }
  | { kind: 'saved-disk'; written: number; deleted: number }
  | { kind: 'downloaded'; what: 'zip' | 'json' }
  | { kind: 'published'; commitUrl: string | null; branch: string; added: number; deleted: number }
  | { kind: 'conflict'; message: string }
  | { kind: 'error'; message: string }

/** Guardar el borrador (SPEC §6.3 pasos 6 y 7). */
export function SaveDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const admin = useAdmin()
  const { reload } = useCatalog()
  const [phase, setPhase] = useState<Phase>({ kind: 'choose' })
  const [deleteOrphans, setDeleteOrphans] = useState(true)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setPhase({ kind: 'choose' })
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  const validation = useMemo(() => (admin.draft ? catalogSchema.safeParse(admin.draft) : null), [admin.draft])
  const issues = validation && !validation.success ? describeIssues(validation.error, admin.draft) : []
  const diff = admin.base && admin.draft ? diffCatalog(admin.base, admin.draft) : null

  const finalCatalog = (): Catalog => ({ ...admin.draft!, updatedAt: new Date().toISOString() })

  const startDisk = async (forcePick = false) => {
    try {
      setPhase({ kind: 'busy', message: 'Abriendo la carpeta del proyecto…' })
      const dir = await getCatalogDirectory(forcePick)
      const diskUpdatedAt = await readDiskUpdatedAt(dir)
      const orphans = await listOrphans(dir, admin.draft!)
      setPhase({ kind: 'confirm-disk', dir, conflict: diskUpdatedAt !== admin.base?.updatedAt, orphans })
    } catch (error) {
      if ((error as DOMException)?.name === 'AbortError') return setPhase({ kind: 'choose' })
      setPhase({ kind: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  }

  const writeDisk = async (dir: FileSystemDirectoryHandle, orphans: string[]) => {
    try {
      setPhase({ kind: 'busy', message: 'Guardando archivos…' })
      const saved = finalCatalog()
      const result = await writeToProject(dir, saved, admin.images, deleteOrphans ? orphans : [])
      await markSaved(saved)
      reload()
      setPhase({ kind: 'saved-disk', ...result })
    } catch (error) {
      setPhase({ kind: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  }

  const zip = async () => {
    try {
      setPhase({ kind: 'busy', message: 'Preparando el paquete…' })
      await downloadZip(finalCatalog(), admin.images, (done, total) =>
        setPhase({ kind: 'busy', message: `Empaquetando fotos ${done} de ${total}…` }),
      )
      setPhase({ kind: 'downloaded', what: 'zip' })
    } catch (error) {
      setPhase({ kind: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  }

  const json = () => {
    downloadJson(finalCatalog())
    setPhase({ kind: 'downloaded', what: 'json' })
  }

  const newImages = admin.images.size / 2

  /** Panel web: un commit en GitHub vía /api/publish (SPEC §21.1). */
  const publish = async () => {
    if (!admin.remote || !diff) return
    try {
      setPhase({ kind: 'busy', message: 'Publicando en el sitio…' })
      const parts = [
        diff.created.length && `${diff.created.length} nuevo(s)`,
        diff.updated.length && `${diff.updated.length} editado(s)`,
        diff.deleted.length && `${diff.deleted.length} eliminado(s)`,
        diff.categoriesChanged && 'categorías',
        diff.storeChanged && 'ajustes',
      ].filter(Boolean)
      const result = await publishCatalog({
        catalog: finalCatalog(),
        images: admin.images,
        baseCatalogSha: admin.remote.catalogSha,
        summary: parts.join(', ') || 'fotos',
      })
      await markSaved(result.catalog, {
        keepPreviews: true,
        remote: { catalogSha: result.catalogSha, headSha: result.commitSha, branch: result.branch },
      })
      setPhase({ kind: 'published', commitUrl: result.commitUrl, branch: result.branch, added: result.added, deleted: result.deleted })
    } catch (error) {
      if (error instanceof ApiError && error.conflict) return setPhase({ kind: 'conflict', message: error.message })
      setPhase({ kind: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  }

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} aria-labelledby="save-title">
      <header className={styles.dialogHead}>
        <h2 id="save-title">Guardar cambios</h2>
        <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Cerrar">
          <Icon name="close" />
        </button>
      </header>

      <div className={styles.dialogBody}>
        {diff && (
          <div className={styles.summary}>
            <span>
              <b>{diff.created.length}</b> nuevos
            </span>
            <span>
              <b>{diff.updated.length}</b> editados
            </span>
            <span>
              <b>{diff.deleted.length}</b> eliminados
            </span>
            <span>
              <b>{newImages}</b> fotos nuevas
            </span>
            {diff.categoriesChanged && <span>Categorías modificadas</span>}
            {diff.storeChanged && <span>Ajustes modificados</span>}
          </div>
        )}

        {issues.length > 0 ? (
          <div className={styles.errorBox} role="alert">
            <strong>Hay {issues.length} problema(s) que impiden guardar:</strong>
            <ul>
              {issues.slice(0, 12).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            {phase.kind === 'choose' && (
              <>
                {WEB_ADMIN ? (
                <div className={styles.option}>
                  <h3>Publicar en el sitio</h3>
                  <p>
                    Crea un commit en GitHub (rama <code>{admin.remote?.branch}</code>) y Cloudflare actualiza el sitio en unos
                    minutos.
                  </p>
                  <div className={styles.chips}>
                    <button type="button" className="btn btn--primary btn--sm" onClick={publish}>
                      <Icon name="upload" /> Publicar
                    </button>
                  </div>
                </div>
                ) : (
                <div className={styles.option}>
                  <h3>Guardar en el proyecto</h3>
                  <p>
                    Escribe directo en <code>public/catalog/</code> de tu copia del repositorio. Disponible en Chrome y Edge de
                    escritorio.
                  </p>
                  {fsAccessSupported() ? (
                    <div className={styles.chips}>
                      <button type="button" className="btn btn--primary btn--sm" onClick={() => startDisk()}>
                        <Icon name="save" /> Guardar en el proyecto
                      </button>
                      <button type="button" className="btn btn--link" onClick={() => startDisk(true)}>
                        Elegir otra carpeta
                      </button>
                    </div>
                  ) : (
                    <p>
                      <strong>Este navegador no lo permite.</strong> Usa el paquete .zip de abajo.
                    </p>
                  )}
                </div>
                )}
                <div className={styles.option}>
                  <h3>{WEB_ADMIN ? 'Respaldo (.zip)' : 'Descargar paquete (.zip)'}</h3>
                  <p>
                    {WEB_ADMIN
                      ? 'Descarga el catálogo y sus fotos sin publicar, por si quieres guardar una copia.'
                      : 'Funciona en cualquier navegador. Incluye el catálogo y todas sus fotos.'}
                  </p>
                  <div className={styles.chips}>
                    <button type="button" className="btn btn--outline btn--sm" onClick={zip}>
                      <Icon name="download" /> Descargar .zip
                    </button>
                    <button
                      type="button"
                      className="btn btn--link"
                      onClick={json}
                      disabled={newImages > 0}
                      title={newImages > 0 ? 'Hay fotos nuevas: usa el .zip' : undefined}
                    >
                      Solo catalog.json
                    </button>
                  </div>
                </div>
              </>
            )}

            {phase.kind === 'busy' && (
              <p role="status" aria-live="polite">
                {phase.message}
              </p>
            )}

            {phase.kind === 'confirm-disk' && (
              <div className={styles.option}>
                <h3>Confirmar guardado en “{phase.dir.name}”</h3>
                {phase.conflict && (
                  <div className={styles.errorBox} role="alert">
                    El <code>catalog.json</code> del proyecto cambió desde que abriste el panel (¿otra persona guardó o hiciste
                    <code>git pull</code>?). Si continúas, lo reemplazas con tu borrador.
                  </div>
                )}
                {phase.orphans.length > 0 && (
                  <label className={styles.check}>
                    <input type="checkbox" checked={deleteOrphans} onChange={(e) => setDeleteOrphans(e.target.checked)} />
                    Borrar {phase.orphans.length} foto(s) que ya no usa ningún producto
                  </label>
                )}
                <div className={styles.chips}>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setPhase({ kind: 'choose' })}>
                    Volver
                  </button>
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => writeDisk(phase.dir, phase.orphans)}>
                    {phase.conflict ? 'Reemplazar de todos modos' : 'Guardar'}
                  </button>
                </div>
              </div>
            )}

            {phase.kind === 'saved-disk' && (
              <div className={`${styles.option} ${styles.success}`} role="status">
                <h3>Guardado en el proyecto</h3>
                <p>
                  {phase.written} archivo(s) de foto escritos{phase.deleted ? `, ${phase.deleted} borrados` : ''} y{' '}
                  <code>catalog.json</code> actualizado.
                </p>
                <ol className={styles.steps}>
                  <li>
                    En GitHub Desktop (o con <code>git</code>): commit de <code>public/catalog</code> y push.
                  </li>
                  <li>
                    Cloudflare Pages publica solo después del push (unos minutos), incluidas las vistas previas para
                    compartir.
                  </li>
                </ol>
                <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
                  Listo
                </button>
              </div>
            )}

            {phase.kind === 'published' && (
              <div className={`${styles.option} ${styles.success}`} role="status">
                <h3>Publicado</h3>
                <p>
                  Cambios guardados en GitHub (rama <code>{phase.branch}</code>)
                  {phase.added ? `, ${phase.added} foto(s) nuevas` : ''}
                  {phase.deleted ? `, ${phase.deleted} foto(s) sin uso eliminadas` : ''}. Cloudflare publicará el sitio en unos
                  minutos; mientras tanto las fotos nuevas se ven desde tu navegador.
                </p>
                <div className={styles.chips}>
                  {phase.commitUrl && (
                    <a className="btn btn--link" href={phase.commitUrl} target="_blank" rel="noopener noreferrer">
                      Ver el cambio en GitHub
                    </a>
                  )}
                  <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
                    Listo
                  </button>
                </div>
              </div>
            )}

            {phase.kind === 'conflict' && (
              <div className={styles.errorBox} role="alert">
                <strong>No se publicó: {phase.message}.</strong> Otra persona publicó cambios después de que abriste el panel.
                Tu borrador sigue guardado en este navegador. Recarga para traer la versión nueva: el panel te ofrecerá
                restaurar tu borrador; revisa que no borre lo que publicó la otra persona antes de volver a publicar.
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={async () => {
                      onClose()
                      await initAdmin(true)
                    }}
                  >
                    Recargar
                  </button>
                </div>
              </div>
            )}

            {phase.kind === 'downloaded' && WEB_ADMIN && (
              <div className={`${styles.option} ${styles.success}`} role="status">
                <h3>Respaldo descargado</h3>
                <p>El archivo no publica nada: sirve como copia o para cargarlo luego con “Importar”.</p>
                <button type="button" className="btn btn--outline btn--sm" onClick={onClose}>
                  Cerrar
                </button>
              </div>
            )}

            {phase.kind === 'downloaded' && !WEB_ADMIN && (
              <div className={`${styles.option} ${styles.success}`} role="status">
                <h3>{phase.what === 'zip' ? 'Paquete descargado' : 'catalog.json descargado'}</h3>
                <ol className={styles.steps}>
                  {phase.what === 'zip' ? (
                    <li>
                      Borra la carpeta <code>public/catalog</code> del proyecto y descomprime el .zip dentro de <code>public/</code>{' '}
                      (quedará <code>public/catalog/…</code>).
                    </li>
                  ) : (
                    <li>
                      Reemplaza <code>public/catalog/catalog.json</code> con el archivo descargado.
                    </li>
                  )}
                  <li>
                    Pulsa “Recargar desde el proyecto” para confirmar que quedó bien; luego commit y push de{' '}
                    <code>public/catalog</code>.
                  </li>
                </ol>
                <div className={styles.chips}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={async () => {
                      await initAdmin(true)
                      reload()
                      onClose()
                    }}
                  >
                    Recargar desde el proyecto
                  </button>
                  <button type="button" className="btn btn--outline btn--sm" onClick={onClose}>
                    Cerrar
                  </button>
                </div>
              </div>
            )}

            {phase.kind === 'error' && (
              <div className={styles.errorBox} role="alert">
                {phase.message}
                <div style={{ marginTop: 10 }}>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setPhase({ kind: 'choose' })}>
                    Volver
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}
