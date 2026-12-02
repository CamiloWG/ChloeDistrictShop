import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useReadyCatalog } from '../catalog/CatalogContext'
import { formatPrice } from '../catalog/format'
import {
  applyFilters,
  buildFacets,
  countPanelFilters,
  DEFAULT_FILTERS,
  parseFilters,
  publicProducts,
  serializeFilters,
  sortedCategories,
  SORT_OPTIONS,
  type FilterState,
  type SortKey,
} from '../catalog/filters'
import { GENERAL_MESSAGE, whatsappUrl } from '../catalog/whatsapp'
import { CategoryTiles } from '../components/CategoryTiles'
import { FilterSheet } from '../components/FilterSheet'
import { Hero } from '../components/Hero'
import { Icon } from '../components/Icon'
import { ProductCard } from '../components/ProductCard'
import { MessageState } from '../components/StateViews'
import styles from './HomePage.module.css'

export function HomePage() {
  const catalog = useReadyCatalog()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filters = useMemo(() => parseFilters(params), [params])

  const visible = useMemo(() => publicProducts(catalog), [catalog])
  const categories = useMemo(() => sortedCategories(catalog.categories), [catalog])
  const categoryName = (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? ''

  const withProducts = categories
    .map((category) => {
      const items = visible.filter((p) => p.categoryId === category.id)
      return { category, count: items.length, cover: items.find((p) => p.featured) ?? items[0] }
    })
    .filter((c) => c.count > 0)

  // Las facetas se calculan sobre la categoría elegida, para no ofrecer opciones sin resultados.
  const facets = useMemo(
    () => buildFacets(filters.category ? visible.filter((p) => p.categoryId === filters.category) : visible),
    [visible, filters.category],
  )
  const results = useMemo(() => applyFilters(visible, categories, filters), [visible, categories, filters])
  const featured = useMemo(
    () => applyFilters(visible, categories, DEFAULT_FILTERS).filter((p) => p.status === 'available'),
    [visible, categories],
  )

  const update = (patch: Partial<FilterState>) =>
    setParams(serializeFilters({ ...filters, ...patch }), { replace: true, preventScrollReset: true })

  const clearPanel = () =>
    update({ brands: [], sizes: [], colors: [], minPrice: null, maxPrice: null, onlyAvailable: false })
  const clearAll = () => setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })

  const pills = activePills(filters, update)
  const panelCount = countPanelFilters(filters)
  const activeCategory = categories.find((c) => c.id === filters.category)

  return (
    <>
      <title>{activeCategory ? `${activeCategory.name} — Chloe District` : 'Chloe District — Catálogo'}</title>
      <Hero
        featured={featured}
        categoryName={categoryName}
        whatsappHref={whatsappUrl(catalog.store.whatsapp, GENERAL_MESSAGE)}
      />
      <CategoryTiles categories={withProducts} />

      <section id="catalogo" className={styles.catalog} aria-labelledby="catalog-title">
        <h2 id="catalog-title" className="visually-hidden">
          Catálogo de productos
        </h2>
        <div className={styles.chipbar}>
          <div className={`container ${styles.chips}`} role="group" aria-label="Filtrar por categoría">
            <button
              type="button"
              className="chip"
              aria-pressed={!filters.category}
              onClick={() => update({ category: null })}
            >
              Todo <small>{visible.length}</small>
            </button>
            {withProducts.map(({ category, count }) => (
              <button
                key={category.id}
                type="button"
                className="chip"
                aria-pressed={filters.category === category.id}
                onClick={() => update({ category: category.id })}
              >
                {category.name} <small>{count}</small>
              </button>
            ))}
          </div>
        </div>

        <div className={`container ${styles.toolbar}`}>
          <p className={styles.results} aria-live="polite">
            <b>{results.length}</b> producto{results.length === 1 ? '' : 's'}
            {filters.q && (
              <>
                {' '}
                para “<span className={styles.query}>{filters.q}</span>”
              </>
            )}
          </p>
          <label className={styles.sort}>
            <Icon name="sort" size={16} />
            <span className={styles.sortLabel}>Ordenar:</span>
            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as SortKey })}
              aria-label="Ordenar productos"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={14} />
          </label>
          <button
            type="button"
            className={styles.filterBtn}
            onClick={() => setFiltersOpen(true)}
            aria-haspopup="dialog"
          >
            <Icon name="filter" size={16} />
            Filtros
            {panelCount > 0 && <span className={styles.filterCount}>{panelCount}</span>}
          </button>
        </div>

        {pills.length > 0 && (
          <div className={`container ${styles.pills}`}>
            {pills.map((pill) => (
              <button key={pill.key} type="button" className={styles.pill} onClick={pill.remove}>
                {pill.label}
                <Icon name="close" size={14} />
                <span className="visually-hidden">Quitar filtro</span>
              </button>
            ))}
            <button type="button" className="btn btn--link" onClick={clearAll}>
              Limpiar todo
            </button>
          </div>
        )}

        <div className="container">
          {results.length > 0 ? (
            <div className={styles.grid}>
              {results.map((product, i) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryName(product.categoryId)}
                  index={i}
                />
              ))}
            </div>
          ) : (
            <MessageState
              title="No encontramos prendas con esos filtros"
              action={
                <button type="button" className="btn btn--secondary" onClick={clearAll}>
                  Limpiar filtros
                </button>
              }
            >
              Prueba con otra búsqueda o quita algunos filtros.
            </MessageState>
          )}
        </div>
      </section>

      <FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        facets={facets}
        state={filters}
        resultCount={results.length}
        onChange={update}
        onClear={clearPanel}
      />
    </>
  )
}

function activePills(f: FilterState, update: (patch: Partial<FilterState>) => void) {
  const pills: { key: string; label: string; remove: () => void }[] = []
  if (f.q) pills.push({ key: 'q', label: `“${f.q}”`, remove: () => update({ q: '' }) })
  f.brands.forEach((b) =>
    pills.push({ key: `b-${b}`, label: b, remove: () => update({ brands: f.brands.filter((x) => x !== b) }) }),
  )
  f.sizes.forEach((s) =>
    pills.push({ key: `s-${s}`, label: `Talla ${s}`, remove: () => update({ sizes: f.sizes.filter((x) => x !== s) }) }),
  )
  f.colors.forEach((c) =>
    pills.push({ key: `c-${c}`, label: c, remove: () => update({ colors: f.colors.filter((x) => x !== c) }) }),
  )
  if (f.minPrice != null || f.maxPrice != null) {
    const label =
      f.minPrice != null && f.maxPrice != null
        ? `${formatPrice(f.minPrice)} – ${formatPrice(f.maxPrice)}`
        : f.minPrice != null
          ? `Desde ${formatPrice(f.minPrice)}`
          : `Hasta ${formatPrice(f.maxPrice)}`
    pills.push({ key: 'price', label, remove: () => update({ minPrice: null, maxPrice: null }) })
  }
  if (f.onlyAvailable) pills.push({ key: 'avail', label: 'Solo disponibles', remove: () => update({ onlyAvailable: false }) })
  return pills
}
