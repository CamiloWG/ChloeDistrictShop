import { Link } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import { discountPercent, normalizeText } from '../catalog/format'
import type { Product } from '../catalog/schema'
import { FavoriteButton } from './FavoriteButton'
import { Price } from './Price'
import styles from './ProductCard.module.css'

export const CARD_SIZES = '(min-width: 1440px) 18vw, (min-width: 1024px) 23vw, (min-width: 640px) 31vw, 47vw'

export function ProductBadge({ product }: { product: Product }) {
  if (product.status === 'sold_out') return <span className="badge">Agotado</span>
  const discount = discountPercent(product.price, product.compareAtPrice)
  if (discount) return <span className="badge badge--red">−{discount} %</span>
  if (product.badge) {
    const isNew = normalizeText(product.badge) === 'nuevo'
    return <span className={`badge ${isNew ? 'badge--olive' : ''}`}>{product.badge}</span>
  }
  return null
}

interface ProductCardProps {
  product: Product
  categoryName: string
  index?: number
}

export function ProductCard({ product, categoryName, index = 0 }: ProductCardProps) {
  const { imageUrl } = useCatalog()
  const [cover, second] = product.images
  const href = `/p/${product.id}`

  return (
    <article
      className={`${styles.card} ${product.status === 'sold_out' ? styles.soldOut : ''}`}
      style={{ animationDelay: `${(index % 8) * 45}ms` }}
    >
      <div className={styles.media}>
        <Link to={href} className={styles.mediaLink} tabIndex={-1} aria-hidden="true">
          {cover && (
            <img
              className={styles.cover}
              src={imageUrl(cover.srcSm)}
              srcSet={`${imageUrl(cover.srcSm)} 480w, ${imageUrl(cover.src)} 1200w`}
              sizes={CARD_SIZES}
              width={cover.width}
              height={cover.height}
              alt=""
              loading={index < 4 ? 'eager' : 'lazy'}
              decoding="async"
            />
          )}
          {second && (
            <img
              className={styles.second}
              src={imageUrl(second.srcSm)}
              srcSet={`${imageUrl(second.srcSm)} 480w, ${imageUrl(second.src)} 1200w`}
              sizes={CARD_SIZES}
              width={second.width}
              height={second.height}
              alt=""
              loading="lazy"
              decoding="async"
            />
          )}
        </Link>
        <div className={styles.badge}>
          <ProductBadge product={product} />
        </div>
        <FavoriteButton productId={product.id} productName={product.name} className={styles.fav} />
      </div>

      <div className={styles.body}>
        <p className="eyebrow">{product.brand ?? categoryName}</p>
        <h3 className={styles.title}>
          <Link to={href} className={styles.titleLink}>
            {product.name}
          </Link>
        </h3>
        <Price price={product.price} compareAtPrice={product.compareAtPrice} />
        {product.colors.length > 0 && (
          <ul className={styles.dots} role="list" aria-label={`Colores: ${product.colors.map((c) => c.name).join(', ')}`}>
            {product.colors.map((c) => (
              <li key={c.name} style={{ background: c.hex }} title={c.name} />
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
