import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PUBLIC_SITE_URL, useReadyCatalog } from '../catalog/CatalogContext'
import { useFavorites } from '../catalog/favorites'
import { applyFilters, DEFAULT_FILTERS, publicProducts, sortedCategories } from '../catalog/filters'
import { formatPrice } from '../catalog/format'
import { productOrderMessage, whatsappUrl } from '../catalog/whatsapp'
import { Gallery } from '../components/Gallery'
import { Icon } from '../components/Icon'
import { Price } from '../components/Price'
import { ProductBadge, ProductCard } from '../components/ProductCard'
import { NotFoundPage } from './NotFoundPage'
import styles from './ProductPage.module.css'

export function ProductPage() {
  const { id } = useParams()
  const catalog = useReadyCatalog()
  const visible = useMemo(() => publicProducts(catalog), [catalog])
  const product = visible.find((p) => p.id === id)

  if (!product) return <NotFoundPage title="Este producto ya no está disponible" />
  return <ProductDetail key={product.id} productId={product.id} visible={visible} />
}

function ProductDetail({ productId, visible }: { productId: string; visible: ReturnType<typeof publicProducts> }) {
  const catalog = useReadyCatalog()
  const product = visible.find((p) => p.id === productId)!
  const category = catalog.categories.find((c) => c.id === product.categoryId)
  const { has, toggle } = useFavorites()
  const [color, setColor] = useState<string | null>(product.colors[0]?.name ?? null)
  const [size, setSize] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const soldOut = product.status === 'sold_out'
  // En el panel web (vista previa) el enlace compartido apunta al sitio público.
  const url =
    import.meta.env.MODE === 'admin'
      ? `${PUBLIC_SITE_URL}/p/${product.id}`
      : new URL(`${import.meta.env.BASE_URL}p/${product.id}`, window.location.origin).href
  const orderHref = soldOut
    ? null
    : whatsappUrl(catalog.store.whatsapp, productOrderMessage({ product, size, color, url }))
  const saved = has(product.id)

  const related = useMemo(() => {
    const categories = sortedCategories(catalog.categories)
    return applyFilters(visible, categories, DEFAULT_FILTERS)
      .filter((p) => p.categoryId === product.categoryId && p.id !== product.id && p.status === 'available')
      .slice(0, 4)
  }, [catalog.categories, visible, product.categoryId, product.id])

  const share = async () => {
    const data = { title: `${product.name} — Chloe District`, text: product.name, url }
    try {
      if (navigator.share) {
        await navigator.share(data)
        return
      }
      await navigator.clipboard.writeText(url)
      flash('Enlace copiado')
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError') flash('No se pudo compartir; copia la dirección del navegador')
    }
  }

  const flash = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(null), 2400)
  }

  const title = `${product.name}${product.brand ? ` · ${product.brand}` : ''} — Chloe District`
  const description = `${product.name}${product.brand ? ` de ${product.brand}` : ''}. ${formatPrice(product.price)}. Pide por WhatsApp en Chloe District.`

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />

      <nav className={`container ${styles.crumbs}`} aria-label="Ruta de navegación">
        <ol role="list">
          <li>
            <Link to="/">Catálogo</Link>
          </li>
          {category && (
            <li>
              <Link to={{ pathname: '/', search: `?categoria=${category.id}`, hash: 'catalogo' }}>{category.name}</Link>
            </li>
          )}
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <article className={`container ${styles.pdp}`}>
        <Gallery images={product.images} badge={<ProductBadge product={product} />} />

        <div className={styles.info}>
          <p className="eyebrow">{product.brand ?? category?.name}</p>
          <h1 className={styles.title}>{product.name}</h1>
          <div className={styles.price}>
            <Price price={product.price} compareAtPrice={product.compareAtPrice} />
          </div>

          {product.colors.length > 0 && (
            <fieldset className={styles.block}>
              <legend className={styles.label}>
                Color <span>{color}</span>
              </legend>
              <div className={styles.swatches}>
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={styles.swatch}
                    aria-pressed={color === c.name}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => setColor(c.name)}
                  >
                    <span style={{ background: c.hex }} />
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.sizes.length > 0 && (
            <fieldset className={styles.block}>
              <legend className={styles.label}>
                Talla <span>{size ?? 'Elige tu talla'}</span>
              </legend>
              <div className={styles.sizes}>
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={styles.size}
                    aria-pressed={size === s}
                    onClick={() => setSize((current) => (current === s ? null : s))}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className={styles.actions}>
            {soldOut ? (
              <p className={styles.soldOut}>Producto agotado. Escríbenos y te avisamos si vuelve.</p>
            ) : orderHref ? (
              <a className="btn btn--primary btn--block" href={orderHref} target="_blank" rel="noopener noreferrer">
                <Icon name="whatsapp" />
                Pedir por WhatsApp
              </a>
            ) : null}
            <div className={styles.secondary}>
              <button
                type="button"
                className="btn btn--outline"
                aria-pressed={saved}
                onClick={() => toggle(product.id)}
              >
                <Icon name="heart" filled={saved} />
                {saved ? 'Guardado' : 'Guardar'}
              </button>
              <button type="button" className="btn btn--outline" onClick={share}>
                <Icon name="share" />
                Compartir
              </button>
            </div>
          </div>
          {orderHref && (
            <p className={styles.help}>Te respondemos por WhatsApp para confirmar talla y disponibilidad.</p>
          )}

          {product.description && (
            <div className={styles.block}>
              <h2 className={styles.label}>Descripción</h2>
              <p className={styles.description}>{product.description}</p>
            </div>
          )}
        </div>
      </article>

      {related.length > 0 && (
        <section className={`container ${styles.related}`} aria-labelledby="related-title">
          <h2 id="related-title" className="h2">
            También te puede <em>gustar</em>
          </h2>
          <div className={styles.relatedGrid}>
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} categoryName={category?.name ?? ''} index={i} />
            ))}
          </div>
        </section>
      )}

      {orderHref && (
        <div className={styles.stickyBar}>
          <Price price={product.price} compareAtPrice={product.compareAtPrice} className={styles.stickyPrice} />
          <a className="btn btn--primary" href={orderHref} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" />
            Pedir
          </a>
        </div>
      )}

      <div className={styles.toast} role="status" aria-live="polite" data-visible={toast ? true : undefined}>
        {toast}
      </div>
    </>
  )
}
