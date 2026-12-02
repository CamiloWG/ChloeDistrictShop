import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import type { Product } from '../catalog/schema'
import styles from './Hero.module.css'

interface HeroProps {
  featured: Product[]
  categoryName: (id: string) => string
  whatsappHref: string | null
}

/** Hero editorial con collage de destacados (SPEC §8.5). Textos provisionales: P-04. */
export function Hero({ featured, categoryName, whatsappHref }: HeroProps) {
  const { imageUrl } = useCatalog()
  const picks = featured.filter((p) => p.images.length > 0).slice(0, 3)

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={`eyebrow ${styles.eyebrow}`}>Catálogo · Colección disponible</p>
          <h1 id="hero-title" className={styles.title}>
            <span>Viste el</span> <em>distrito.</em>
          </h1>
          <p className={styles.sub}>
            Chaquetas, rompevientos, hoodies, busos y conjuntos. Escoge tu prenda, escríbenos por WhatsApp y es tuya.
          </p>
          <div className={styles.ctas}>
            <Link to={{ hash: 'catalogo' }} className="btn btn--primary" preventScrollReset>
              Ver catálogo
            </Link>
            {whatsappHref && (
              <a href={whatsappHref} className="btn btn--ghost-light" target="_blank" rel="noopener noreferrer">
                Escríbenos
              </a>
            )}
          </div>
        </div>

        {picks.length > 0 && (
          <div className={styles.collage} data-count={picks.length}>
            {picks.map((p, i) => (
              <Link key={p.id} to={`/p/${p.id}`} className={styles.polaroid} style={{ '--i': i } as CSSProperties}>
                <img
                  src={imageUrl(p.images[0].srcSm)}
                  srcSet={`${imageUrl(p.images[0].srcSm)} 480w, ${imageUrl(p.images[0].src)} 1200w`}
                  sizes="(min-width: 1024px) 22vw, 45vw"
                  width={p.images[0].width}
                  height={p.images[0].height}
                  alt={p.images[0].alt}
                  fetchPriority={i === 1 ? 'high' : 'auto'}
                />
                <span className={styles.caption}>{categoryName(p.categoryId)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
