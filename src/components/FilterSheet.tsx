import { useEffect, useRef } from 'react'
import { normalizeText } from '../catalog/format'
import { countPanelFilters, type Facets, type FilterState } from '../catalog/filters'
import type { Size } from '../catalog/schema'
import styles from './FilterSheet.module.css'
import { Icon } from './Icon'

interface FilterSheetProps {
  open: boolean
  onClose: () => void
  facets: Facets
  state: FilterState
  resultCount: number
  onChange: (patch: Partial<FilterState>) => void
  onClear: () => void
}

const toggle = <T,>(list: T[], value: T, same: (a: T, b: T) => boolean = Object.is) =>
  list.some((v) => same(v, value)) ? list.filter((v) => !same(v, value)) : [...list, value]

const sameText = (a: string, b: string) => normalizeText(a) === normalizeText(b)

/**
 * Panel de filtros (SPEC §8.6, RF-04). <dialog> nativo: gestiona foco y Escape.
 * En móvil es un bottom sheet; en escritorio, un panel lateral. Los cambios se aplican al instante.
 */
export function FilterSheet({ open, onClose, facets, state, resultCount, onChange, onClear }: FilterSheetProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const active = countPanelFilters(state)

  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-labelledby="filters-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose() // clic en el fondo
      }}
    >
      <div className={styles.panel}>
        <header className={styles.head}>
          <h2 id="filters-title" className={styles.title}>
            Filtros {active > 0 && <span className={styles.count}>{active}</span>}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar filtros">
            <Icon name="close" size={22} />
          </button>
        </header>

        <div className={styles.body}>
          {facets.brands.length > 0 && (
            <fieldset className={styles.group}>
              <legend className={styles.legend}>Marca</legend>
              <div className={styles.options}>
                {facets.brands.map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    className="chip"
                    aria-pressed={state.brands.some((b) => sameText(b, brand))}
                    onClick={() => onChange({ brands: toggle(state.brands, brand, sameText) })}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {facets.sizes.length > 0 && (
            <fieldset className={styles.group}>
              <legend className={styles.legend}>Talla</legend>
              <div className={styles.sizes}>
                {facets.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={styles.size}
                    aria-pressed={state.sizes.includes(size)}
                    onClick={() => onChange({ sizes: toggle<Size>(state.sizes, size) })}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {facets.colors.length > 0 && (
            <fieldset className={styles.group}>
              <legend className={styles.legend}>Color</legend>
              <div className={styles.options}>
                {facets.colors.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    className={`chip ${styles.colorChip}`}
                    aria-pressed={state.colors.some((c) => sameText(c, color.name))}
                    onClick={() => onChange({ colors: toggle(state.colors, color.name, sameText) })}
                  >
                    <span className={styles.swatch} style={{ background: color.hex }} aria-hidden="true" />
                    {color.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {facets.priceRange && (
            <fieldset className={styles.group}>
              <legend className={styles.legend}>Precio (COP)</legend>
              <div className={styles.priceInputs}>
                <label>
                  <span>Desde</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    placeholder={String(facets.priceRange.min)}
                    value={state.minPrice ?? ''}
                    onChange={(e) => onChange({ minPrice: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })}
                  />
                </label>
                <label>
                  <span>Hasta</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    placeholder={String(facets.priceRange.max)}
                    value={state.maxPrice ?? ''}
                    onChange={(e) => onChange({ maxPrice: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })}
                  />
                </label>
              </div>
            </fieldset>
          )}

          <label className={styles.switchRow}>
            <span>Solo disponibles</span>
            <input
              type="checkbox"
              role="switch"
              className={styles.switch}
              checked={state.onlyAvailable}
              onChange={(e) => onChange({ onlyAvailable: e.target.checked })}
            />
          </label>
        </div>

        <footer className={styles.foot}>
          <button type="button" className="btn btn--outline" onClick={onClear} disabled={active === 0}>
            Limpiar
          </button>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Ver {resultCount} producto{resultCount === 1 ? '' : 's'}
          </button>
        </footer>
      </div>
    </dialog>
  )
}
