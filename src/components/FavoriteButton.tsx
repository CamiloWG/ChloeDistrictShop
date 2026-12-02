import { useFavorites } from '../catalog/favorites'
import { Icon } from './Icon'
import styles from './FavoriteButton.module.css'

interface FavoriteButtonProps {
  productId: string
  productName: string
  className?: string
}

export function FavoriteButton({ productId, productName, className = '' }: FavoriteButtonProps) {
  const { has, toggle } = useFavorites()
  const active = has(productId)
  return (
    <button
      type="button"
      className={`${styles.fav} ${className}`}
      aria-pressed={active}
      aria-label={active ? `Quitar ${productName} de favoritos` : `Guardar ${productName} en favoritos`}
      onClick={() => toggle(productId)}
    >
      <Icon name="heart" size={18} filled={active} />
    </button>
  )
}
