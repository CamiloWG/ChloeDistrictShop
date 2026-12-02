import { createStore, get, set } from 'idb-keyval'
import type { Catalog } from '../catalog/schema'
import { referencedImages } from './diff'

/**
 * "Guardar en el proyecto" con la File System Access API (SPEC §6.3 paso 6).
 * Solo Chrome/Edge de escritorio; en el resto se usa el paquete .zip.
 */

type PermissionMode = { mode: 'read' | 'readwrite' }
interface PermissionAwareHandle extends FileSystemDirectoryHandle {
  queryPermission?: (opts: PermissionMode) => Promise<PermissionState>
  requestPermission?: (opts: PermissionMode) => Promise<PermissionState>
}
type DirectoryPicker = (opts?: { id?: string; mode?: 'read' | 'readwrite'; startIn?: string }) => Promise<FileSystemDirectoryHandle>

const picker = (): DirectoryPicker | undefined =>
  (window as unknown as { showDirectoryPicker?: DirectoryPicker }).showDirectoryPicker

export const fsAccessSupported = () => typeof window !== 'undefined' && typeof picker() === 'function'

const handles = (() => {
  try {
    return createStore('cd-admin-fs', 'handles')
  } catch {
    return null
  }
})()

/** Pide (o recupera) acceso de escritura a public/catalog. Requiere un clic del usuario. */
export async function getCatalogDirectory(forcePick = false): Promise<FileSystemDirectoryHandle> {
  let handle: PermissionAwareHandle | undefined
  if (!forcePick && handles) handle = await get<PermissionAwareHandle>('catalog', handles).catch(() => undefined)

  if (handle) {
    const mode: PermissionMode = { mode: 'readwrite' }
    const current = (await handle.queryPermission?.(mode)) ?? 'prompt'
    if (current !== 'granted' && (await handle.requestPermission?.(mode)) !== 'granted') handle = undefined
  }

  if (!handle) {
    const pick = picker()
    if (!pick) throw new Error('Este navegador no permite guardar directo en el proyecto. Usa "Descargar paquete".')
    handle = (await pick({ id: 'cd-catalog', mode: 'readwrite', startIn: 'documents' })) as PermissionAwareHandle
  }

  const hasCatalog = await handle
    .getFileHandle('catalog.json')
    .then(() => true)
    .catch(() => false)
  if (!hasCatalog) {
    throw new Error(`La carpeta "${handle.name}" no es public/catalog (no contiene catalog.json). Elige public/catalog del proyecto.`)
  }
  if (handles) await set('catalog', handle, handles).catch(() => undefined)
  return handle
}

export async function readDiskUpdatedAt(dir: FileSystemDirectoryHandle): Promise<string | null> {
  try {
    const file = await (await dir.getFileHandle('catalog.json')).getFile()
    const data = JSON.parse(await file.text()) as { updatedAt?: string }
    return data.updatedAt ?? null
  } catch {
    return null
  }
}

/** Archivos de images/ que el catálogo ya no referencia. */
export async function listOrphans(dir: FileSystemDirectoryHandle, catalog: Catalog): Promise<string[]> {
  const used = referencedImages(catalog)
  const imagesDir = await dir.getDirectoryHandle('images', { create: true })
  const orphans: string[] = []
  for await (const [name, entry] of imagesDir.entries()) {
    if (entry.kind === 'file' && !used.has(`images/${name}`)) orphans.push(name)
  }
  return orphans.sort()
}

async function writeFile(dir: FileSystemDirectoryHandle, name: string, data: Blob | string) {
  const handle = await dir.getFileHandle(name, { create: true })
  const writable = await handle.createWritable()
  try {
    await writable.write(data)
  } finally {
    await writable.close()
  }
}

/**
 * Escribe primero las imágenes nuevas y al final catalog.json, para que el JSON nunca apunte
 * a fotos que aún no existen.
 */
export async function writeToProject(
  dir: FileSystemDirectoryHandle,
  catalog: Catalog,
  images: Map<string, Blob>,
  orphansToDelete: string[],
): Promise<{ written: number; deleted: number }> {
  const imagesDir = await dir.getDirectoryHandle('images', { create: true })
  const used = referencedImages(catalog)
  let written = 0
  for (const [path, blob] of images) {
    if (!used.has(path)) continue
    await writeFile(imagesDir, path.replace(/^images\//, ''), blob)
    written++
  }
  await writeFile(dir, 'catalog.json', JSON.stringify(catalog, null, 2) + '\n')
  let deleted = 0
  for (const name of orphansToDelete) {
    await imagesDir.removeEntry(name).then(() => deleted++).catch(() => undefined)
  }
  return { written, deleted }
}
