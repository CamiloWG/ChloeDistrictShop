import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { normalizeText } from '../catalog/format'
import { sortedCategories } from '../catalog/filters'
import type { Product, ProductStatus } from '../catalog/schema'
import { Icon } from '../components/Icon'
import styles from './admin.module.css'
import { otherBrands, STATUS_LABEL } from './adminUtils'
import { BrandInput, PriceInput } from './fields'
import { adminImageUrl, deleteProduct, duplicateProduct, moveProduct, patchProduct, useAdmin } from './store'
import { useToast } from './toastContext'

type Pending = 'precio' | 'marca' | 'tallas' | null

/** Lista de productos agrupada por categoría, con edición rápida de precio, marca y estado. */
export function ProductList() {
  const { draft } = useAdmin()
  const navigate = useNavigate()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState<ProductStatus | ''>('')
  const [pending, setPending] = useState<Pending>(null)

  const products = useMemo(() => draft?.products ?? [], [draft?.products])
  const categories = useMemo(() => sortedCategories(draft?.categories ?? []), [draft?.categories])
  const brands = useMemo(
    () => [...new Set(products.map((p) => p.brand).filter((b): b is string => !!b))].sort((a, b) => a.localeCompare(b, 'es')),
    [products],
  )

  const counts = {
    precio: products.filter((p) => p.price == null).length,
    marca: products.filter((p) => !p.brand).length,
    tallas: products.filter((p) => p.sizes.length === 0).length,
  }

  const tokens = normalizeText(query).split(/\s+/).filter(Boolean)
  const filtered = products.filter((p) => {
    if (category && p.categoryId !== category) return false
    if (status && p.status !== status) return false
    if (pending === 'precio' && p.price != null) return false
    if (pending === 'marca' && p.brand) return false
    if (pending === 'tallas' && p.sizes.length > 0) return false
    if (tokens.length) {
      const text = normalizeText(`${p.name} ${p.brand ?? ''} ${p.id}`)
      if (!tokens.every((t) => text.includes(t))) return false
    }
    return true
  })

  const remove = (p: Product) => {
    if (!window.confirm(`¿Eliminar "${p.name}"? Se quitará del borrador; se confirma al guardar.`)) return
    deleteProduct(p.id)
    toast(`"${p.name}" eliminado del borrador`)
  }

  const duplicate = (p: Product) => {
    const id = duplicateProduct(p.id)
    if (id) {
      toast('Copia creada como oculta')
      navigate(`/admin/producto/${id}`)
    }
  }

  return (
    <>
      <div className={styles.toolbar}>
        <input
          className={`${styles.input} ${styles.search}`}
          type="search"
          placeholder="Buscar por nombre o marca…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar productos"
        />
        <select className={styles.select} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className={styles.select}
          value={status}
          onChange={(e) => setStatus(e.target.value as ProductStatus | '')}
          aria-label="Estado"
        >
          <option value="">Todos los estados</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Link to="/admin/producto/nuevo" className="btn btn--secondary btn--sm">
          <Icon name="plus" /> Nuevo producto
        </Link>
      </div>

      {(counts.precio > 0 || counts.marca > 0 || counts.tallas > 0) && (
        <div className={styles.pending}>
          <span>Pendientes por completar:</span>
          {(['precio', 'marca', 'tallas'] as const).map(
            (key) =>
              counts[key] > 0 && (
                <button key={key} type="button" aria-pressed={pending === key} onClick={() => setPending(pending === key ? null : key)}>
                  {counts[key]} sin {key}
                </button>
              ),
          )}
        </div>
      )}

      <datalist id="cd-brands">
        {brands.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      {filtered.length === 0 && <p className={styles.hint}>No hay productos con esos filtros.</p>}

      {categories.map((cat) => {
        const items = filtered.filter((p) => p.categoryId === cat.id).sort((a, b) => a.order - b.order)
        if (items.length === 0) return null
        const all = products.filter((p) => p.categoryId === cat.id).sort((a, b) => a.order - b.order)
        return (
          <section key={cat.id} className={styles.group} aria-labelledby={`g-${cat.id}`}>
            <h2 id={`g-${cat.id}`} className={styles.groupTitle}>
              {cat.name} <small>{items.length}</small>
            </h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Foto</th>
                    <th scope="col">Producto</th>
                    <th scope="col">Marca</th>
                    <th scope="col">Precio (COP)</th>
                    <th scope="col">Estado</th>
                    <th scope="col">
                      <span className="visually-hidden">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => {
                    const index = all.findIndex((x) => x.id === p.id)
                    return (
                      <tr key={p.id} data-hidden={p.status === 'hidden' || undefined}>
                        <td>
                          {p.images[0] ? (
                            <img className={styles.thumb} src={adminImageUrl(p.images[0].srcSm)} alt="" loading="lazy" />
                          ) : (
                            <div className={styles.thumb} />
                          )}
                        </td>
                        <td className={styles.nameCell}>
                          <Link to={`/admin/producto/${p.id}`}>{p.name}</Link>
                          <small>
                            {p.sizes.length ? p.sizes.join(' · ') : 'Sin tallas'} · {p.colors.length} color{p.colors.length === 1 ? '' : 'es'}
                          </small>
                        </td>
                        <td>
                          <BrandInput
                            className={styles.inlineInput}
                            value={p.brand}
                            existing={otherBrands(products, p.id)}
                            onCommit={(brand) => patchProduct(p.id, { brand })}
                            aria-label={`Marca de ${p.name}`}
                          />
                        </td>
                        <td>
                          <PriceInput
                            className={styles.inlineInput}
                            value={p.price}
                            placeholder="Sin precio"
                            onCommit={(price) => {
                              const compareAtPrice =
                                p.compareAtPrice != null && price != null && p.compareAtPrice <= price ? null : p.compareAtPrice
                              patchProduct(p.id, { price, compareAtPrice })
                            }}
                            aria-label={`Precio de ${p.name}`}
                          />
                        </td>
                        <td>
                          <select
                            className={styles.statusSelect}
                            value={p.status}
                            onChange={(e) => patchProduct(p.id, { status: e.target.value as ProductStatus })}
                            aria-label={`Estado de ${p.name}`}
                          >
                            {Object.entries(STATUS_LABEL).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={`${styles.iconBtn} ${styles.star}`}
                              aria-pressed={p.featured}
                              title={p.featured ? 'Quitar de destacados' : 'Marcar como destacado'}
                              aria-label={p.featured ? `Quitar ${p.name} de destacados` : `Destacar ${p.name}`}
                              onClick={() => patchProduct(p.id, { featured: !p.featured })}
                            >
                              <Icon name="star" size={16} filled={p.featured} />
                            </button>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              disabled={index <= 0}
                              aria-label={`Subir ${p.name}`}
                              title="Subir"
                              onClick={() => moveProduct(p.id, -1)}
                            >
                              <Icon name="arrow-up" size={16} />
                            </button>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              disabled={index >= all.length - 1}
                              aria-label={`Bajar ${p.name}`}
                              title="Bajar"
                              onClick={() => moveProduct(p.id, 1)}
                            >
                              <Icon name="arrow-down" size={16} />
                            </button>
                            <Link className={styles.iconBtn} to={`/admin/producto/${p.id}`} aria-label={`Editar ${p.name}`} title="Editar">
                              <Icon name="edit" size={16} />
                            </Link>
                            <button type="button" className={styles.iconBtn} aria-label={`Duplicar ${p.name}`} title="Duplicar" onClick={() => duplicate(p)}>
                              <Icon name="copy" size={16} />
                            </button>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              data-danger
                              aria-label={`Eliminar ${p.name}`}
                              title="Eliminar"
                              onClick={() => remove(p)}
                            >
                              <Icon name="trash" size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )
      })}
    </>
  )
}
