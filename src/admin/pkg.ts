import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import { CATALOG_BASE } from '../catalog/CatalogContext'
import type { Catalog } from '../catalog/schema'
import { referencedImages } from './diff'

/** Paquete .zip / .json del catálogo para cualquier navegador (SPEC §6.3 pasos 6 y 8). */

const stamp = () => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function catalogJson(catalog: Catalog): string {
  return JSON.stringify(catalog, null, 2) + '\n'
}

export function downloadJson(catalog: Catalog) {
  downloadBlob(new Blob([catalogJson(catalog)], { type: 'application/json' }), 'catalog.json')
}

/**
 * Paquete completo: catalog/catalog.json + catalog/images/* (todas las fotos referenciadas,
 * nuevas y existentes), listo para reemplazar public/catalog/.
 */
export async function downloadZip(catalog: Catalog, newImages: Map<string, Blob>, onProgress?: (done: number, total: number) => void) {
  const paths = [...referencedImages(catalog)]
  const files: Zippable = { 'catalog/catalog.json': strToU8(catalogJson(catalog)) }
  let done = 0
  for (const path of paths) {
    const blob = newImages.get(path) ?? (await fetchExisting(path))
    // Las WebP ya vienen comprimidas: se guardan sin recomprimir (level 0).
    files[`catalog/${path}`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }]
    onProgress?.(++done, paths.length)
  }
  const zipped = zipSync(files)
  downloadBlob(new Blob([zipped as BlobPart], { type: 'application/zip' }), `chloe-district-catalogo-${stamp()}.zip`)
}

async function fetchExisting(path: string): Promise<Blob> {
  const res = await fetch(`${CATALOG_BASE}${path}`)
  if (!res.ok) throw new Error(`No se encontró la imagen ${path} en el proyecto`)
  return res.blob()
}

/** Lee un .zip o .json exportado antes. Las fotos del .zip se tratan como nuevas. */
export async function readPackage(file: File): Promise<{ data: unknown; images: Map<string, Blob> }> {
  if (file.name.toLowerCase().endsWith('.json')) {
    return { data: JSON.parse(await file.text()), images: new Map() }
  }
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()))
  const jsonKey = Object.keys(entries).find((k) => /(^|\/)catalog\.json$/.test(k))
  if (!jsonKey) throw new Error('El .zip no contiene catalog.json')
  const prefix = jsonKey.slice(0, -'catalog.json'.length)
  const images = new Map<string, Blob>()
  for (const [name, bytes] of Object.entries(entries)) {
    if (!name.startsWith(`${prefix}images/`) || name.endsWith('/')) continue
    const path = name.slice(prefix.length)
    const type = path.endsWith('.webp') ? 'image/webp' : path.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream'
    images.set(path, new Blob([bytes as BlobPart], { type }))
  }
  return { data: JSON.parse(strFromU8(entries[jsonKey])), images }
}
