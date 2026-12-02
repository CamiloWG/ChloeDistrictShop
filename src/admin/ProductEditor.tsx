import { useId, useMemo, useState, type DragEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { CatalogContext, useCatalog } from '../catalog/CatalogContext'
import { normalizeText, slugify } from '../catalog/format'
import { sortedCategories } from '../catalog/filters'
import { productSchema, SIZES, type Product, type ProductColor } from '../catalog/schema'
import { Icon } from '../components/Icon'
import { ProductCard } from '../components/ProductCard'
import styles from './admin.module.css'
import { canonicalBrand, otherBrands, STATUS_LABEL } from './adminUtils'
import { BrandInput, PriceInput } from './fields'
import { processImage } from './images'
import {
  addImageBlobs,
  adminImageUrl,
  deleteProduct,
  releaseUnsavedImages,
  saveProduct,
  useAdmin,
} from './store'
import { useToast } from './toastContext'

const COLOR_PRESETS: ProductColor[] = [
  { name: 'Negro', hex: '#141414' },
  { name: 'Blanco', hex: '#f4f2ee' },
  { name: 'Gris', hex: '#9a9a9a' },
  { name: 'Gris oscuro', hex: '#3a4250' },
  { name: 'Crema', hex: '#efe3c2' },
  { name: 'Beige', hex: '#c8b08c' },
  { name: 'Camel', hex: '#b9855e' },
  { name: 'Café', hex: '#7a5236' },
  { name: 'Rojo', hex: '#b3122b' },
  { name: 'Azul', hex: '#2340a8' },
  { name: 'Azul marino', hex: '#1b2a55' },
  { name: 'Azul cielo', hex: '#9db8e0' },
  { name: 'Verde', hex: '#1e7a45' },
  { name: 'Oliva', hex: '#5c5c43' },
]
const BADGE_SUGGESTIONS = ['Nuevo', 'Últimas unidades', 'Top Quality', 'Oferta']

type Errors = Partial<Record<keyof Product | 'form', string>>

function emptyProduct(categoryId: string): Product {
  return {
    id: 'nuevo',
    name: '',
    brand: null,
    categoryId,
    price: null,
    compareAtPrice: null,
    description: '',
    images: [],
    sizes: [],
    colors: [],
    badge: null,
    status: 'available',
    featured: false,
    createdAt: new Date().toISOString(),
    order: 0,
  }
}

export function ProductEditor() {
  const { id } = useParams()
  const { draft } = useAdmin()
  const isNew = !id || id === 'nuevo'
  const existing = isNew ? undefined : draft?.products.find((p) => p.id === id)

  if (!draft) return null
  if (!isNew && !existing) {
    return (
      <div className={styles.errorBox}>
        No existe el producto “{id}” en el borrador. <Link to="/admin">Volver a la lista</Link>
      </div>
    )
  }
  const categories = sortedCategories(draft.categories)
  return <EditorForm key={id ?? 'nuevo'} initial={existing ?? emptyProduct(categories[0]?.id ?? '')} isNew={isNew} />
}

function EditorForm({ initial, isNew }: { initial: Product; isNew: boolean }) {
  const { draft } = useAdmin()
  const catalogCtx = useCatalog()
  const navigate = useNavigate()
  const toast = useToast()
  const uid = useId()
  const [form, setForm] = useState<Product>(() => structuredClone(initial))
  const [errors, setErrors] = useState<Errors>({})
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null)
  const [uploadErrors, setUploadErrors] = useState<string[]>([])
  const [dragOver, setDragOver] = useState(false)

  const products = draft?.products ?? []
  const categories = sortedCategories(draft?.categories ?? [])
  const brandsOthers = otherBrands(products, isNew ? null : initial.id)
  const categoryName = categories.find((c) => c.id === form.categoryId)?.name ?? ''
  const set = <K extends keyof Product>(key: K, value: Product[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e))
  }
  const field = (key: keyof Product) => `${uid}-${key}`

  const brandHint = useMemo(() => {
    if (!form.brand) return null
    const canonical = canonicalBrand(form.brand, brandsOthers)
    return canonical && canonical !== form.brand ? `Se guardará como «${canonical}», igual que en otros productos.` : null
  }, [form.brand, brandsOthers])

  /* ───────── Fotos ───────── */
  const addFiles = async (files: FileList | File[]) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'))
    const room = 8 - form.images.length
    if (list.length === 0) return
    if (room <= 0) {
      setUploadErrors(['Ya hay 8 fotos (el máximo).'])
      return
    }
    const batch = list.slice(0, room)
    const failures: string[] = list.length > room ? [`Solo se agregaron ${room}: el máximo es 8 fotos.`] : []
    const prefix = (isNew ? slugify(form.name) : form.id) || 'producto'
    setUploading({ done: 0, total: batch.length })
    for (const [i, file] of batch.entries()) {
      try {
        const img = await processImage(file, prefix)
        addImageBlobs([
          [img.src, img.big],
          [img.srcSm, img.small],
        ])
        setForm((f) =>
          f.images.some((x) => x.src === img.src)
            ? f
            : {
                ...f,
                images: [
                  ...f.images,
                  { src: img.src, srcSm: img.srcSm, alt: f.name.trim() || 'Foto del producto', width: img.width, height: img.height },
                ],
              },
        )
      } catch (error) {
        failures.push(error instanceof Error ? error.message : `No se pudo procesar "${file.name}"`)
      }
      setUploading({ done: i + 1, total: batch.length })
    }
    setUploading(null)
    setUploadErrors(failures)
  }

  const moveImage = (index: number, dir: -1 | 1) =>
    setForm((f) => {
      const images = [...f.images]
      const target = index + dir
      if (!images[target]) return f
      ;[images[index], images[target]] = [images[target], images[index]]
      return { ...f, images }
    })

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    void addFiles(e.dataTransfer.files)
  }

  /* ───────── Colores ───────── */
  const setColor = (index: number, patch: Partial<ProductColor>) =>
    set('colors', form.colors.map((c, i) => (i === index ? { ...c, ...patch } : c)))
  const addColor = (color: ProductColor) => {
    if (form.colors.length >= 8 || form.colors.some((c) => normalizeText(c.name) === normalizeText(color.name))) return
    set('colors', [...form.colors, color])
  }

  /* ───────── Guardar ───────── */
  const submit = () => {
    const candidate: Product = {
      ...form,
      name: form.name.trim(),
      brand: form.brand ? canonicalBrand(form.brand, brandsOthers) : null,
      badge: form.badge?.trim() ? form.badge.trim() : null,
      description: form.description.trim(),
      colors: form.colors.map((c) => ({ ...c, name: c.name.trim() })),
    }
    const parsed = productSchema.safeParse(candidate)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = (issue.path[0] as keyof Product) ?? 'form'
        next[key] ??= issue.message
      }
      setErrors(next)
      toast('Revisa los campos marcados')
      return
    }
    setErrors({})
    saveProduct(parsed.data, isNew ? null : initial.id)
    toast(isNew ? `"${parsed.data.name}" agregado al borrador` : 'Cambios aplicados al borrador')
    navigate('/admin')
  }

  const cancel = () => {
    releaseUnsavedImages()
    navigate('/admin')
  }

  const remove = () => {
    if (!window.confirm(`¿Eliminar "${initial.name}"?`)) return
    deleteProduct(initial.id)
    toast(`"${initial.name}" eliminado del borrador`)
    navigate('/admin')
  }

  const err = (key: keyof Product) =>
    errors[key] ? (
      <span className={styles.error} id={`${field(key)}-err`}>
        {errors[key]}
      </span>
    ) : null
  const invalid = (key: keyof Product) => (errors[key] ? { 'aria-invalid': true, 'aria-describedby': `${field(key)}-err` } : {})

  // El preview usa el mismo componente que ve el cliente, resolviendo fotos aún no guardadas.
  const previewCtx = useMemo(() => ({ ...catalogCtx, imageUrl: adminImageUrl }), [catalogCtx])

  return (
    <div className={styles.editor}>
      <div>
        <div className={styles.editorHead}>
          <Link to="/admin" className="btn btn--outline btn--sm" onClick={() => releaseUnsavedImages()}>
            <Icon name="arrow-left" /> Lista
          </Link>
          <h1>{isNew ? 'Nuevo producto' : initial.name}</h1>
        </div>

        <section className={styles.card} aria-labelledby={`${uid}-basic`}>
          <h2 id={`${uid}-basic`} className={styles.cardTitle}>
            Información
          </h2>
          <div className={styles.fields}>
            <label className={`${styles.field} ${styles.full}`}>
              <span>Nombre *</span>
              <input
                className={styles.input}
                value={form.name}
                maxLength={80}
                onChange={(e) => set('name', e.target.value)}
                {...invalid('name')}
              />
              {err('name')}
            </label>
            <label className={styles.field}>
              <span>Marca</span>
              <BrandInput
                className={styles.input}
                value={form.brand}
                existing={brandsOthers}
                onCommit={(brand) => set('brand', brand)}
                placeholder="Opcional"
                {...invalid('brand')}
              />
              {brandHint ? <small>{brandHint}</small> : err('brand')}
            </label>
            <label className={styles.field}>
              <span>Categoría *</span>
              <select
                className={styles.select}
                value={form.categoryId}
                onChange={(e) => set('categoryId', e.target.value)}
                {...invalid('categoryId')}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {err('categoryId')}
            </label>
            <label className={styles.field}>
              <span>Precio (COP)</span>
              <PriceInput
                className={styles.input}
                value={form.price}
                placeholder="Vacío = Consultar precio"
                onCommit={(v) => set('price', v)}
                {...invalid('price')}
              />
              {err('price')}
            </label>
            <label className={styles.field}>
              <span>Precio anterior (oferta)</span>
              <PriceInput
                className={styles.input}
                value={form.compareAtPrice}
                placeholder="Opcional, mayor que el precio"
                onCommit={(v) => set('compareAtPrice', v)}
                {...invalid('compareAtPrice')}
              />
              {err('compareAtPrice') ?? <small>Si lo llenas, la tarjeta muestra el descuento.</small>}
            </label>
            <label className={styles.field}>
              <span>Etiqueta</span>
              <input
                className={styles.input}
                list={`${uid}-badges`}
                maxLength={20}
                placeholder="Opcional: Nuevo, Últimas unidades…"
                value={form.badge ?? ''}
                onChange={(e) => set('badge', e.target.value || null)}
                {...invalid('badge')}
              />
              <datalist id={`${uid}-badges`}>
                {BADGE_SUGGESTIONS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
              {err('badge')}
            </label>
            <div className={`${styles.field} ${styles.full}`}>
              <span id={`${uid}-status`}>Estado</span>
              <div className={styles.segmented} role="radiogroup" aria-labelledby={`${uid}-status`}>
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={`${uid}-status`}
                      value={value}
                      checked={form.status === value}
                      onChange={() => set('status', value as Product['status'])}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <small>“Oculto” lo conserva en el catálogo pero no lo muestra al público.</small>
            </div>
            <label className={`${styles.check} ${styles.full}`}>
              <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
              Destacado (aparece primero y puede salir en la portada)
            </label>
            <label className={`${styles.field} ${styles.full}`}>
              <span>Descripción</span>
              <textarea
                className={styles.textarea}
                maxLength={600}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                {...invalid('description')}
              />
              <small>{form.description.length}/600</small>
              {err('description')}
            </label>
          </div>
        </section>

        <section className={styles.card} aria-labelledby={`${uid}-photos`}>
          <h2 id={`${uid}-photos`} className={styles.cardTitle}>
            Fotos ({form.images.length}/8)
          </h2>
          <label
            className={styles.dropzone}
            data-over={dragOver || undefined}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <Icon name="upload" size={26} />
            <span>
              {uploading
                ? `Procesando ${uploading.done} de ${uploading.total}…`
                : 'Arrastra fotos aquí o haz clic para elegirlas'}
            </span>
            <small>Se convierten a WebP de 1200 y 480 px en tu navegador. Máx. 15 MB por foto.</small>
            <input
              type="file"
              accept="image/*"
              multiple
              className="visually-hidden"
              disabled={!!uploading}
              onChange={(e) => {
                if (e.target.files) void addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          {uploadErrors.length > 0 && (
            <ul className={styles.error} style={{ marginTop: 8 }}>
              {uploadErrors.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
          {err('images')}
          {form.images.length > 0 && (
            <div className={styles.photos}>
              {form.images.map((img, i) => (
                <div key={img.src} className={styles.photo}>
                  <img src={adminImageUrl(img.srcSm)} alt="" />
                  <div className={styles.photoBar}>
                    <span className={styles.cover}>{i === 0 ? 'Portada' : `Foto ${i + 1}`}</span>
                    <span>
                      <button type="button" className={styles.iconBtn} disabled={i === 0} onClick={() => moveImage(i, -1)} aria-label="Mover a la izquierda">
                        <Icon name="arrow-left" size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        disabled={i === form.images.length - 1}
                        onClick={() => moveImage(i, 1)}
                        aria-label="Mover a la derecha"
                      >
                        <Icon name="arrow-right" size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        data-danger
                        onClick={() => set('images', form.images.filter((_, n) => n !== i))}
                        aria-label={`Quitar foto ${i + 1}`}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </span>
                  </div>
                  <input
                    className={styles.input}
                    value={img.alt}
                    maxLength={160}
                    placeholder="Describe la foto"
                    aria-label={`Texto alternativo de la foto ${i + 1}`}
                    onChange={(e) =>
                      set('images', form.images.map((x, n) => (n === i ? { ...x, alt: e.target.value } : x)))
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card} aria-labelledby={`${uid}-variants`}>
          <h2 id={`${uid}-variants`} className={styles.cardTitle}>
            Tallas y colores
          </h2>
          <div className={styles.field}>
            <span>Tallas disponibles</span>
            <div className={styles.chips}>
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  aria-pressed={form.sizes.includes(s)}
                  onClick={() =>
                    set('sizes', form.sizes.includes(s) ? form.sizes.filter((x) => x !== s) : SIZES.filter((x) => x === s || form.sizes.includes(x)))
                  }
                >
                  {s}
                </button>
              ))}
            </div>
            <small>Sin tallas marcadas, el detalle no muestra selector (útil para accesorios).</small>
          </div>

          <div className={styles.field} style={{ marginTop: 20 }}>
            <span>Colores ({form.colors.length}/8)</span>
            {form.colors.map((c, i) => (
              <div key={i} className={styles.colorRow}>
                <input type="color" value={c.hex} onChange={(e) => setColor(i, { hex: e.target.value })} aria-label={`Tono del color ${i + 1}`} />
                <input
                  className={styles.input}
                  value={c.name}
                  maxLength={30}
                  onChange={(e) => setColor(i, { name: e.target.value })}
                  aria-label={`Nombre del color ${i + 1}`}
                />
                <button
                  type="button"
                  className={styles.iconBtn}
                  data-danger
                  onClick={() => set('colors', form.colors.filter((_, n) => n !== i))}
                  aria-label={`Quitar color ${c.name}`}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
            {err('colors')}
            <div className={styles.presets}>
              {COLOR_PRESETS.filter((p) => !form.colors.some((c) => normalizeText(c.name) === normalizeText(p.name))).map((p) => (
                <button key={p.name} type="button" className={styles.preset} onClick={() => addColor(p)} disabled={form.colors.length >= 8}>
                  <i style={{ background: p.hex }} /> {p.name}
                </button>
              ))}
              <button
                type="button"
                className={styles.preset}
                onClick={() => addColor({ name: `Color ${form.colors.length + 1}`, hex: '#888888' })}
                disabled={form.colors.length >= 8}
              >
                <Icon name="plus" size={14} /> Otro
              </button>
            </div>
          </div>
        </section>

        <footer className={styles.editorFoot}>
          {!isNew && (
            <button type="button" className="btn btn--outline btn--sm" onClick={remove}>
              <Icon name="trash" /> Eliminar
            </button>
          )}
          <span className={styles.spacer} />
          <button type="button" className="btn btn--outline btn--sm" onClick={cancel}>
            Cancelar
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={submit} disabled={!!uploading}>
            {isNew ? 'Agregar al borrador' : 'Aplicar cambios'}
          </button>
        </footer>
      </div>

      <aside className={styles.previewCol} aria-label="Vista previa">
        <p className={styles.cardTitle}>Así se verá la tarjeta</p>
        <div className={styles.previewBox}>
          <CatalogContext value={previewCtx}>
            <ProductCard product={{ ...form, name: form.name || 'Nombre del producto' }} categoryName={categoryName} />
          </CatalogContext>
        </div>
      </aside>
    </div>
  )
}
