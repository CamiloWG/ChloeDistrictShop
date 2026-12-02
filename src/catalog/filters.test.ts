import { beforeEach, describe, expect, it } from 'vitest'
import { catalog, product } from '../test/fixtures'
import {
  applyFilters,
  buildFacets,
  DEFAULT_FILTERS,
  parseFilters,
  publicProducts,
  serializeFilters,
  type FilterState,
} from './filters'
import type { Product } from './schema'

const categories = catalog([]).categories
const run = (products: Product[], patch: Partial<FilterState>) =>
  applyFilters(products, categories, { ...DEFAULT_FILTERS, ...patch }).map((p) => p.id)

describe('publicProducts (RF-01)', () => {
  const items = [
    product({ id: 'a', status: 'available' }),
    product({ id: 'b', status: 'sold_out' }),
    product({ id: 'c', status: 'hidden' }),
  ]
  it('nunca muestra ocultos', () => {
    expect(publicProducts(catalog(items)).map((p) => p.id)).toEqual(['a', 'b'])
  })
  it('oculta agotados si la tienda lo pide', () => {
    const c = catalog(items)
    c.store.showSoldOut = false
    expect(publicProducts(c).map((p) => p.id)).toEqual(['a'])
  })
})

describe('applyFilters', () => {
  let items: Product[]
  beforeEach(() => {
    items = [
      product({ id: 'hugo', name: 'Chaqueta acolchada', brand: 'Hugo', price: 289000, sizes: ['M', 'L'], featured: true, order: 1 }),
      product({
        id: 'pantalon',
        name: 'Conjunto polo y pantalón',
        categoryId: 'conjuntos-polo',
        price: 150000,
        colors: [{ name: 'Azul', hex: '#2340a8' }],
        createdAt: '2026-12-02T10:00:00.000Z',
        order: 1,
      }),
      product({ id: 'agotado', name: 'Chaleco', price: 90000, status: 'sold_out', order: 2 }),
      product({ id: 'sin-precio', name: 'Rompevientos', price: null, order: 3 }),
    ]
  })

  it('busca sin distinguir mayúsculas ni tildes, también por marca (RF-03)', () => {
    expect(run(items, { q: 'PANTALON' })).toEqual(['pantalon'])
    expect(run(items, { q: 'hugo' })).toEqual(['hugo'])
    expect(run(items, { q: 'conjuntos polo' })).toEqual(['pantalon']) // nombre de categoría
  })

  it('filtra por categoría, marca, talla, color y precio (RF-02, RF-04)', () => {
    expect(run(items, { category: 'conjuntos-polo' })).toEqual(['pantalon'])
    expect(run(items, { brands: ['HUGO'] })).toEqual(['hugo'])
    expect(run(items, { sizes: ['L'] })).toEqual(['hugo'])
    expect(run(items, { colors: ['azul'] })).toEqual(['pantalon'])
    expect(run(items, { minPrice: 100000, maxPrice: 200000 })).toEqual(['pantalon'])
    expect(run(items, { onlyAvailable: true })).not.toContain('agotado')
  })

  it('pone los agotados al final y los sin precio al final al ordenar por precio (RF-01, RF-05)', () => {
    expect(run(items, { sort: 'featured' }).at(-1)).toBe('agotado')
    expect(run(items, { sort: 'featured' })[0]).toBe('hugo')
    expect(run(items, { sort: 'price-asc' })).toEqual(['pantalon', 'hugo', 'sin-precio', 'agotado'])
    expect(run(items, { sort: 'price-desc' })).toEqual(['hugo', 'pantalon', 'sin-precio', 'agotado'])
    expect(run(items, { sort: 'newest' })[0]).toBe('pantalon')
  })

  it('arma facetas solo con valores existentes', () => {
    const f = buildFacets(items)
    expect(f.brands).toEqual(['Hugo'])
    expect(f.sizes).toEqual(['M', 'L'])
    expect(f.colors.map((c) => c.name)).toEqual(['Azul'])
    expect(f.priceRange).toEqual({ min: 90000, max: 289000 })
  })
})

describe('estado en la URL (RF-06)', () => {
  it('ida y vuelta conserva el estado', () => {
    const state: FilterState = {
      ...DEFAULT_FILTERS,
      q: 'chaqueta negra',
      category: 'chaquetas',
      brands: ['Hugo', 'Boss'],
      sizes: ['M', 'XL'],
      minPrice: 50000,
      onlyAvailable: true,
      sort: 'price-asc',
    }
    const params = serializeFilters(state)
    expect(params.toString()).toContain('categoria=chaquetas')
    expect(parseFilters(params)).toEqual(state)
  })

  it('ignora valores inválidos', () => {
    const parsed = parseFilters(new URLSearchParams('orden=raro&talla=M,XXXL&min=-5'))
    expect(parsed.sort).toBe('featured')
    expect(parsed.sizes).toEqual(['M'])
    expect(parsed.minPrice).toBeNull()
  })

  it('los valores por defecto no ensucian la URL', () => {
    expect(serializeFilters(DEFAULT_FILTERS).toString()).toBe('')
  })
})
