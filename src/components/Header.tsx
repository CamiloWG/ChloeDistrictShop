import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useCatalog } from '../catalog/CatalogContext'
import { useFavorites } from '../catalog/favorites'
import { GENERAL_MESSAGE, whatsappUrl } from '../catalog/whatsapp'
import styles from './Header.module.css'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { SearchBox } from './SearchBox'

export function Header() {
  const { state } = useCatalog()
  const { ids } = useFavorites()
  const [searchOpen, setSearchOpen] = useState(false)
  const wa = state.status === 'ready' ? whatsappUrl(state.catalog.store.whatsapp, GENERAL_MESSAGE) : null

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link to="/" className={styles.logoLink} aria-label="Chloe District, ir al inicio">
          <Logo className={styles.logo} />
        </Link>

        <nav className={styles.nav} aria-label="Principal">
          <NavLink to="/" end className={styles.navLink}>
            Catálogo
          </NavLink>
          <Link to={{ pathname: '/', hash: 'categorias' }} className={styles.navLink}>
            Categorías
          </Link>
          <NavLink to="/favoritos" className={styles.navLink}>
            Favoritos
          </NavLink>
        </nav>

        <SearchBox className={styles.searchDesktop} />

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.onlyMobile}`}
            aria-label={searchOpen ? 'Cerrar búsqueda' : 'Buscar'}
            aria-expanded={searchOpen}
            aria-controls="cd-mobile-search"
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Icon name={searchOpen ? 'close' : 'search'} size={21} />
          </button>
          <Link to="/favoritos" className={styles.iconBtn} aria-label={`Favoritos (${ids.length})`}>
            <Icon name="heart" size={21} />
            {ids.length > 0 && (
              <span className={styles.count} aria-hidden="true">
                {ids.length}
              </span>
            )}
          </Link>
          {wa && (
            <a className={styles.iconBtn} href={wa} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
              <Icon name="whatsapp" size={21} />
            </a>
          )}
        </div>
      </div>

      {searchOpen && (
        <div id="cd-mobile-search" className={`container ${styles.mobileSearch}`}>
          <SearchBox autoFocus onSubmitted={() => setSearchOpen(false)} />
        </div>
      )}
    </header>
  )
}
