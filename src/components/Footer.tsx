import { Link } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import { publicProducts, sortedCategories } from '../catalog/filters'
import { GENERAL_MESSAGE, instagramUrl, whatsappUrl } from '../catalog/whatsapp'
import styles from './Footer.module.css'
import { Logo } from './Logo'

const YEAR = new Date().getFullYear()

export function Footer() {
  const { state } = useCatalog()
  const catalog = state.status === 'ready' ? state.catalog : null
  const visible = catalog ? publicProducts(catalog) : []
  const categories = catalog
    ? sortedCategories(catalog.categories).filter((c) => visible.some((p) => p.categoryId === c.id))
    : []
  const wa = catalog ? whatsappUrl(catalog.store.whatsapp, GENERAL_MESSAGE) : null
  const ig = catalog ? instagramUrl(catalog.store.instagram) : null

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <Link to="/" aria-label="Chloe District, ir al inicio" className={styles.logoLink}>
          <Logo variant="stacked" tone="dark" className={styles.logo} />
        </Link>

        <div className={styles.cols}>
          {categories.length > 0 && (
            <nav aria-label="Categorías">
              <h2 className={styles.colTitle}>Catálogo</h2>
              <ul role="list">
                {categories.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <Link to={{ pathname: '/', search: `?categoria=${c.id}`, hash: 'catalogo' }}>{c.name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div>
            <h2 className={styles.colTitle}>Pedidos</h2>
            <ul role="list">
              {wa && (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
              )}
              <li>
                <Link to="/favoritos">Mis favoritos</Link>
              </li>
            </ul>
            <p className={styles.note}>Elige tu prenda y escríbenos: confirmamos talla y disponibilidad por WhatsApp.</p>
          </div>
          {ig && (
            <div>
              <h2 className={styles.colTitle}>Síguenos</h2>
              <ul role="list">
                <li>
                  <a href={ig} target="_blank" rel="noopener noreferrer">
                    Instagram
                  </a>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
      <div className="container">
        <p className={styles.legal}>© {YEAR} Chloe District</p>
      </div>
    </footer>
  )
}
