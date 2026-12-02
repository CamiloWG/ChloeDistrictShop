import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useCatalog } from '../catalog/CatalogContext'
import type { ProductImage } from '../catalog/schema'
import styles from './Gallery.module.css'
import { Icon } from './Icon'

interface GalleryProps {
  images: ProductImage[]
  badge?: ReactNode
}

/**
 * Galería del detalle (SPEC §8.5): desliza en móvil (scroll-snap), miniaturas en escritorio
 * y visor a pantalla completa con <dialog> (foco y Escape nativos).
 */
export function Gallery({ images, badge }: GalleryProps) {
  const { imageUrl } = useCatalog()
  const track = useRef<HTMLDivElement>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState(0)
  const [zoomIndex, setZoomIndex] = useState<number | null>(null)

  // Índice activo según el desplazamiento del carrusel.
  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const dialog = viewer.current
    if (!dialog) return
    if (zoomIndex != null && !dialog.open) dialog.showModal()
    if (zoomIndex == null && dialog.open) dialog.close()
  }, [zoomIndex])

  const goTo = (index: number) => {
    const el = track.current
    if (!el) return
    el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' })
    setActive(index)
  }

  if (images.length === 0) return <div className={styles.empty} aria-hidden="true" />

  const step = (delta: number) =>
    setZoomIndex((i) => (i == null ? i : (i + delta + images.length) % images.length))

  return (
    <div className={styles.gallery}>
      <div className={styles.stage}>
        <div ref={track} className={styles.track} tabIndex={0} aria-label="Fotos del producto" role="region">
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              className={styles.slide}
              onClick={() => setZoomIndex(i)}
              aria-label={`Ampliar foto ${i + 1} de ${images.length}`}
            >
              <img
                src={imageUrl(img.src)}
                srcSet={`${imageUrl(img.srcSm)} 480w, ${imageUrl(img.src)} 1200w`}
                sizes="(min-width: 1024px) 55vw, 100vw"
                width={img.width}
                height={img.height}
                alt={img.alt}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
              />
            </button>
          ))}
        </div>
        {badge && <div className={styles.badge}>{badge}</div>}
        <span className={styles.zoomHint} aria-hidden="true">
          <Icon name="expand" size={16} />
        </span>
        {images.length > 1 && (
          <>
            <div className={styles.dots} aria-hidden="true">
              {images.map((img, i) => (
                <span key={img.src} data-active={i === active || undefined} />
              ))}
            </div>
            <button
              type="button"
              className={`${styles.arrow} ${styles.prev}`}
              onClick={() => goTo(Math.max(0, active - 1))}
              disabled={active === 0}
              aria-label="Foto anterior"
            >
              <Icon name="arrow-left" />
            </button>
            <button
              type="button"
              className={`${styles.arrow} ${styles.next}`}
              onClick={() => goTo(Math.min(images.length - 1, active + 1))}
              disabled={active === images.length - 1}
              aria-label="Foto siguiente"
            >
              <Icon name="arrow-right" />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className={styles.thumbs}>
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              aria-current={i === active}
              aria-label={`Ver foto ${i + 1}`}
              onClick={() => goTo(i)}
            >
              <img src={imageUrl(img.srcSm)} alt="" width={img.width} height={img.height} loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={viewer}
        className={styles.viewer}
        aria-label="Visor de fotos"
        onClose={() => setZoomIndex(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
      >
        {zoomIndex != null && (
          <>
            <img src={imageUrl(images[zoomIndex].src)} alt={images[zoomIndex].alt} />
            <button type="button" className={styles.viewerClose} onClick={() => setZoomIndex(null)} aria-label="Cerrar visor">
              <Icon name="close" size={24} />
            </button>
            {images.length > 1 && (
              <>
                <button type="button" className={`${styles.viewerNav} ${styles.prev}`} onClick={() => step(-1)} aria-label="Foto anterior">
                  <Icon name="arrow-left" size={24} />
                </button>
                <button type="button" className={`${styles.viewerNav} ${styles.next}`} onClick={() => step(1)} aria-label="Foto siguiente">
                  <Icon name="arrow-right" size={24} />
                </button>
                <p className={styles.viewerCount}>
                  {zoomIndex + 1} / {images.length}
                </p>
              </>
            )}
          </>
        )}
      </dialog>
    </div>
  )
}
