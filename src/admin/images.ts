/**
 * Procesamiento de fotos en el navegador (SPEC §6.3 paso 4):
 * orientación EXIF, versiones de 1200 y 480 px, WebP ≈ 0,82 (JPEG 0,85 si el navegador no codifica WebP)
 * y nombre por hash del contenido para no servir nunca una foto vieja desde la caché.
 */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
const BIG = 1200
const SMALL = 480

export interface ProcessedImage {
  src: string
  srcSm: string
  width: number
  height: number
  big: Blob
  small: Blob
}

async function encode(bitmap: ImageBitmap, maxSide: number): Promise<{ blob: Blob; width: number; height: number }> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('El navegador no permite procesar imágenes (canvas 2D no disponible)')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

  let blob = await toBlob('image/webp', 0.82)
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.85)
  if (!blob) throw new Error('No se pudo convertir la imagen')
  return { blob, width, height }
}

async function shortHash(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return [...new Uint8Array(digest)]
    .slice(0, 4)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function processImage(file: File, prefix: string): Promise<ProcessedImage> {
  if (!file.type.startsWith('image/')) throw new Error(`"${file.name}" no es una imagen`)
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(`"${file.name}" pesa más de 15 MB`)

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const big = await encode(bitmap, BIG)
    const small = await encode(bitmap, SMALL)
    const ext = big.blob.type === 'image/webp' ? 'webp' : 'jpg'
    const hash = await shortHash(big.blob)
    return {
      src: `images/${prefix}-${hash}.${ext}`,
      srcSm: `images/${prefix}-${hash}-sm.${ext}`,
      width: big.width,
      height: big.height,
      big: big.blob,
      small: small.blob,
    }
  } finally {
    bitmap.close()
  }
}
