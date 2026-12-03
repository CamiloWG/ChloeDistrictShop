import { createStore, del, get, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { fetchCatalog } from '../catalog/loadCatalog'
import { CATALOG_BASE } from '../catalog/CatalogContext'
import { uniqueSlug } from '../catalog/format'
import type { Catalog, Category, Product, Store } from '../catalog/schema'
import { getRemoteCatalog, WEB_ADMIN, type RemoteState } from './api'
import { referencedImages } from './diff'

/**
 * Estado del panel (solo desarrollo). Singleton fuera de React para sobrevivir a la navegación
 * (p. ej. "Ver como cliente"), con el borrador persistido en IndexedDB (SPEC §6.3, R-04).
 */

interface StoredDraft {
  draft: Catalog
  baseUpdatedAt: string
  savedAt: string
  imagePaths: string[]
}

export interface AdminState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: string | null
  base: Catalog | null
  draft: Catalog | null
  /** Fotos nuevas aún no guardadas en el proyecto: ruta → Blob. */
  images: Map<string, Blob>
  /** Ruta → URL de objeto para mostrarlas en el navegador. */
  objectUrls: Map<string, string>
  /** Borrador encontrado en IndexedDB al abrir, pendiente de restaurar o descartar. */
  pendingDraft: (StoredDraft & { stale: boolean }) | null
  storageWarning: string | null
  /** Panel web: versión del catálogo en GitHub sobre la que se edita (detección de conflictos). */
  remote: RemoteState | null
}

const idb = (() => {
  try {
    return createStore('cd-admin', 'kv')
  } catch {
    return null
  }
})()
const DRAFT_KEY = 'draft'
const IMG_PREFIX = 'img:'

let state: AdminState = {
  status: 'idle',
  error: null,
  base: null,
  draft: null,
  images: new Map(),
  objectUrls: new Map(),
  pendingDraft: null,
  storageWarning: null,
  remote: null,
}
const listeners = new Set<() => void>()

function setState(patch: Partial<AdminState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export function useAdmin(): AdminState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export const getAdminState = () => state

/* ───────── Carga ───────── */

export async function initAdmin(force = false) {
  if (!force && state.status !== 'idle') return
  setState({ status: 'loading', error: null })
  try {
    // Panel web: el catálogo vigente se lee de GitHub vía /api/catalog; local: del proyecto.
    const { catalog: base, remote } = WEB_ADMIN ? await getRemoteCatalog() : { catalog: await fetchCatalog(), remote: null }
    let pendingDraft: AdminState['pendingDraft'] = null
    try {
      const stored = idb ? await get<StoredDraft>(DRAFT_KEY, idb) : undefined
      if (stored && !sameContent(stored.draft, base)) {
        pendingDraft = { ...stored, stale: stored.baseUpdatedAt !== base.updatedAt }
      } else if (stored) {
        await clearStoredDraft() // el borrador ya está aplicado en el proyecto
      }
    } catch {
      setState({ storageWarning: 'No se pudo leer el borrador guardado en este navegador.' })
    }
    clearObjectUrls()
    setState({ status: 'ready', base, draft: structuredClone(base), images: new Map(), pendingDraft, remote })
  } catch (error) {
    setState({ status: 'error', error: error instanceof Error ? error.message : String(error) })
  }
}

export async function restorePendingDraft() {
  const pending = state.pendingDraft
  if (!pending || !idb) return
  const images = new Map<string, Blob>()
  for (const path of pending.imagePaths) {
    const blob = await get<Blob>(IMG_PREFIX + path, idb).catch(() => undefined)
    if (blob) images.set(path, blob)
  }
  clearObjectUrls()
  setState({
    draft: pending.draft,
    images,
    objectUrls: new Map([...images].map(([p, b]) => [p, URL.createObjectURL(b)])),
    pendingDraft: null,
  })
}

export async function discardDraft() {
  clearObjectUrls()
  setState({ draft: state.base ? structuredClone(state.base) : null, images: new Map(), pendingDraft: null })
  await clearStoredDraft()
}

/* ───────── Persistencia del borrador ───────── */

let persistTimer: number | undefined
function schedulePersist() {
  window.clearTimeout(persistTimer)
  persistTimer = window.setTimeout(persistDraft, 400)
}

async function persistDraft() {
  if (!idb || !state.draft || !state.base) return
  try {
    if (!isDirty(state)) {
      await clearStoredDraft()
      return
    }
    const imagePaths = [...state.images.keys()]
    for (const [path, blob] of state.images) await set(IMG_PREFIX + path, blob, idb)
    await set(
      DRAFT_KEY,
      { draft: state.draft, baseUpdatedAt: state.base.updatedAt, savedAt: new Date().toISOString(), imagePaths } satisfies StoredDraft,
      idb,
    )
    if (state.storageWarning) setState({ storageWarning: null })
  } catch {
    setState({ storageWarning: 'No se pudo guardar el borrador en este navegador. Descarga un .zip como respaldo.' })
  }
}

async function clearStoredDraft() {
  if (!idb) return
  try {
    const stored = await get<StoredDraft>(DRAFT_KEY, idb)
    for (const path of stored?.imagePaths ?? []) await del(IMG_PREFIX + path, idb)
    await del(DRAFT_KEY, idb)
  } catch {
    /* sin almacenamiento */
  }
}

/* ───────── Mutaciones del borrador ───────── */

function mutate(recipe: (draft: Catalog) => Catalog) {
  if (!state.draft) return
  setState({ draft: recipe(state.draft) })
  schedulePersist()
}

export function addImageBlobs(entries: [string, Blob][]) {
  const images = new Map(state.images)
  const objectUrls = new Map(state.objectUrls)
  for (const [path, blob] of entries) {
    images.set(path, blob)
    objectUrls.set(path, URL.createObjectURL(blob))
  }
  setState({ images, objectUrls })
  schedulePersist()
}

/** Guarda un producto (nuevo o existente). Devuelve el id definitivo. */
export function saveProduct(product: Product, originalId: string | null): string {
  let finalId = product.id
  mutate((draft) => {
    const others = draft.products.filter((p) => p.id !== originalId)
    if (!originalId) finalId = uniqueSlug(product.name, others.map((p) => p.id))
    const previous = originalId ? draft.products.find((p) => p.id === originalId) : undefined
    const movedCategory = previous && previous.categoryId !== product.categoryId
    const order =
      !previous || movedCategory ? nextOrder(others, product.categoryId) : product.order
    const next = { ...product, id: finalId, order }
    const products = previous
      ? draft.products.map((p) => (p.id === originalId ? next : p))
      : [...draft.products, next]
    return { ...draft, products }
  })
  pruneImages()
  return finalId
}

export function deleteProduct(id: string) {
  mutate((draft) => ({ ...draft, products: draft.products.filter((p) => p.id !== id) }))
  pruneImages()
}

export function duplicateProduct(id: string): string | null {
  const source = state.draft?.products.find((p) => p.id === id)
  if (!source || !state.draft) return null
  const copy: Product = {
    ...structuredClone(source),
    name: `${source.name} (copia)`.slice(0, 80),
    status: 'hidden',
    featured: false,
    createdAt: new Date().toISOString(),
  }
  return saveProduct(copy, null)
}

export function patchProduct(id: string, patch: Partial<Product>) {
  mutate((draft) => ({
    ...draft,
    products: draft.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  }))
}

/** Mueve un producto dentro de su categoría (dir -1 sube, +1 baja). */
export function moveProduct(id: string, dir: -1 | 1) {
  mutate((draft) => {
    const product = draft.products.find((p) => p.id === id)
    if (!product) return draft
    const siblings = draft.products
      .filter((p) => p.categoryId === product.categoryId)
      .sort((a, b) => a.order - b.order)
    const index = siblings.findIndex((p) => p.id === id)
    const swap = siblings[index + dir]
    if (!swap) return draft
    const reordered = [...siblings]
    reordered[index] = swap
    reordered[index + dir] = product
    const orders = new Map(reordered.map((p, i) => [p.id, i + 1]))
    return {
      ...draft,
      products: draft.products.map((p) => (orders.has(p.id) ? { ...p, order: orders.get(p.id)! } : p)),
    }
  })
}

export function saveCategory(category: Category, originalId: string | null) {
  mutate((draft) => {
    if (originalId) {
      return { ...draft, categories: draft.categories.map((c) => (c.id === originalId ? { ...category, id: c.id } : c)) }
    }
    const id = uniqueSlug(category.name, draft.categories.map((c) => c.id))
    const order = Math.max(0, ...draft.categories.map((c) => c.order)) + 1
    return { ...draft, categories: [...draft.categories, { ...category, id, order }] }
  })
}

export function deleteCategory(id: string): boolean {
  if (state.draft?.products.some((p) => p.categoryId === id)) return false
  mutate((draft) => ({ ...draft, categories: draft.categories.filter((c) => c.id !== id) }))
  return true
}

export function moveCategory(id: string, dir: -1 | 1) {
  mutate((draft) => {
    const sorted = [...draft.categories].sort((a, b) => a.order - b.order)
    const i = sorted.findIndex((c) => c.id === id)
    if (!sorted[i + dir]) return draft
    ;[sorted[i], sorted[i + dir]] = [sorted[i + dir], sorted[i]]
    return { ...draft, categories: sorted.map((c, n) => ({ ...c, order: n + 1 })) }
  })
}

export function updateStoreSettings(patch: Partial<Store>) {
  mutate((draft) => ({ ...draft, store: { ...draft.store, ...patch } }))
}

/** Reemplaza el borrador completo (importar un paquete). */
export function replaceDraft(catalog: Catalog, images: Map<string, Blob>) {
  clearObjectUrls()
  setState({
    draft: catalog,
    images,
    objectUrls: new Map([...images].map(([p, b]) => [p, URL.createObjectURL(b)])),
  })
  schedulePersist()
}

/** Tras guardar en el proyecto: el borrador pasa a ser la nueva base. */
export async function markSaved(saved: Catalog, opts: { keepPreviews?: boolean; remote?: RemoteState } = {}) {
  // Panel web: las fotos recién publicadas tardan unos minutos en estar en el sitio público;
  // mientras tanto se siguen mostrando desde el navegador (keepPreviews).
  if (!opts.keepPreviews) clearObjectUrls()
  setState({ base: saved, draft: structuredClone(saved), images: new Map(), remote: opts.remote ?? state.remote })
  await clearStoredDraft()
}

/* ───────── Utilidades ───────── */

export function isDirty(s: AdminState = state): boolean {
  return !!s.base && !!s.draft && (!sameContent(s.base, s.draft) || s.images.size > 0)
}

/** URL para mostrar una imagen del borrador (nueva → objeto; existente → servidor). */
export function adminImageUrl(src: string): string {
  return state.objectUrls.get(src) ?? `${CATALOG_BASE}${src}`
}

/** Elimina del borrador las fotos nuevas que ya no usa ningún producto. */
function pruneImages() {
  if (!state.draft) return
  const used = referencedImages(state.draft)
  const unused = [...state.images.keys()].filter((p) => !used.has(p))
  if (!unused.length) return
  const images = new Map(state.images)
  const objectUrls = new Map(state.objectUrls)
  for (const path of unused) {
    images.delete(path)
    const url = objectUrls.get(path)
    if (url) URL.revokeObjectURL(url)
    objectUrls.delete(path)
  }
  setState({ images, objectUrls })
  schedulePersist()
}

/** Libera las fotos que el editor procesó pero el usuario canceló. */
export function releaseUnsavedImages() {
  pruneImages()
}

function clearObjectUrls() {
  state.objectUrls.forEach((url) => URL.revokeObjectURL(url))
  state = { ...state, objectUrls: new Map() }
}

function nextOrder(products: Product[], categoryId: string) {
  return Math.max(0, ...products.filter((p) => p.categoryId === categoryId).map((p) => p.order)) + 1
}

function sameContent(a: Catalog, b: Catalog) {
  return JSON.stringify({ ...a, updatedAt: '' }) === JSON.stringify({ ...b, updatedAt: '' })
}
