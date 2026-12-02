import { formatPrice } from '../catalog/format'

interface PriceProps {
  price: number | null
  compareAtPrice: number | null
  className?: string
}

/** Precio con precio anterior tachado si hay oferta (SPEC RF-07). */
export function Price({ price, compareAtPrice, className = '' }: PriceProps) {
  if (price == null) {
    return <span className={`price price--ask ${className}`}>{formatPrice(null)}</span>
  }
  const onSale = compareAtPrice != null && compareAtPrice > price
  return (
    <span className={`price-row ${className}`}>
      <span className={`price ${onSale ? 'price--sale' : ''}`}>
        {onSale && <span className="visually-hidden">Precio rebajado: </span>}
        {formatPrice(price)}
      </span>
      {onSale && (
        <s className="price-old">
          <span className="visually-hidden">Antes: </span>
          {formatPrice(compareAtPrice)}
        </s>
      )}
    </span>
  )
}
