import { Link } from 'react-router'
import { useReadyCatalog } from '../catalog/CatalogContext'
import { useFavorites } from '../catalog/favorites'
import { publicProducts } from '../catalog/filters'
import { ProductCard } from '../components/ProductCard'
import { MessageState } from '../components/StateViews'
import styles from './HomePage.module.css'

export function FavoritesPage() {
  const catalog = useReadyCatalog()
  const { ids } = useFavorites()
  const items = publicProducts(catalog).filter((p) => ids.includes(p.id))
  const categoryName = (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? ''

  return (
    <>
      <title>Favoritos — Chloe District</title>
      <section className="container" style={{ paddingTop: 40 }} aria-labelledby="fav-title">
        <p className="eyebrow">Guardados en este dispositivo</p>
        <h1 id="fav-title" className="h2" style={{ margin: '10px 0 28px' }}>
          Tus <em>favoritos</em>
        </h1>
        {items.length > 0 ? (
          <div className={styles.grid}>
            {items.map((p, i) => (
              <ProductCard key={p.id} product={p} categoryName={categoryName(p.categoryId)} index={i} />
            ))}
          </div>
        ) : (
          <MessageState
            title="Aún no tienes favoritos"
            action={
              <Link to="/" className="btn btn--secondary">
                Explorar el catálogo
              </Link>
            }
          >
            Toca el corazón de cualquier prenda para guardarla aquí.
          </MessageState>
        )}
      </section>
    </>
  )
}
