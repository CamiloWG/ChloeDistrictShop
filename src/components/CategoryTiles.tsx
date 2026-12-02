import { Link } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import type { Category, Product } from '../catalog/schema'
import styles from './CategoryTiles.module.css'

interface CategoryTilesProps {
  categories: { category: Category; count: number; cover: Product | undefined }[]
}

/** Mosaico "Compra por categoría" (SPEC §8.5). */
export function CategoryTiles({ categories }: CategoryTilesProps) {
  const { imageUrl } = useCatalog()
  if (categories.length === 0) return null

  return (
    <section id="categorias" className={`container ${styles.section}`} aria-labelledby="cats-title">
      <div className={styles.head}>
        <h2 id="cats-title" className="h2">
          Compra por <em>categoría</em>
        </h2>
        <Link to={{ hash: 'catalogo' }} className="btn btn--link" preventScrollReset>
          Ver todo
        </Link>
      </div>
      <ul className={styles.row} role="list">
        {categories.map(({ category, count, cover }) => (
          <li key={category.id}>
            <Link
              className={styles.tile}
              to={{ search: `?categoria=${category.id}`, hash: 'catalogo' }}
              preventScrollReset
            >
              {cover?.images[0] && (
                <img
                  src={imageUrl(cover.images[0].srcSm)}
                  width={cover.images[0].width}
                  height={cover.images[0].height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              )}
              <span className={styles.label}>
                <small>
                  {count} producto{count === 1 ? '' : 's'}
                </small>
                <b>{category.name}</b>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
