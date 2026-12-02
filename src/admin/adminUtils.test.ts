import { describe, expect, it } from 'vitest'
import { catalog, product } from '../test/fixtures'
import { canonicalBrand, otherBrands, parsePrice } from './adminUtils'
import { diffCatalog, referencedImages } from './diff'

describe('utilidades del admin', () => {
  it('parsePrice acepta separadores de miles', () => {
    expect(parsePrice('189.000')).toBe(189000)
    expect(parsePrice('$ 1.250.000')).toBe(1250000)
    expect(parsePrice('')).toBeNull()
  })

  it('canonicalBrand unifica la escritura con marcas existentes', () => {
    expect(canonicalBrand('  hugo ', ['Hugo', 'Boss'])).toBe('Hugo')
    expect(canonicalBrand('Nueva Marca', ['Hugo'])).toBe('Nueva Marca')
    expect(canonicalBrand('   ', ['Hugo'])).toBeNull()
  })

  it('otherBrands excluye el producto en edición', () => {
    const items = [product({ id: 'a', brand: 'Hugo' }), product({ id: 'b', brand: 'Boss' })]
    expect(otherBrands(items, 'a')).toEqual(['Boss'])
  })

  it('diffCatalog resume los cambios', () => {
    const a = product({ id: 'a' })
    const b = product({ id: 'b' })
    const base = catalog([a, b])
    const draft = catalog([{ ...a, price: 1 }, product({ id: 'c' })])
    draft.store = { ...draft.store, instagram: 'chloedistrict' }
    const d = diffCatalog(base, draft)
    expect(d.created.map((p) => p.id)).toEqual(['c'])
    expect(d.updated.map((p) => p.id)).toEqual(['a'])
    expect(d.deleted.map((p) => p.id)).toEqual(['b'])
    expect(d.storeChanged).toBe(true)
    expect(d.total).toBe(4)
  })

  it('referencedImages lista portada y miniatura', () => {
    const p = product({ id: 'a' })
    expect([...referencedImages(catalog([p]))]).toEqual([p.images[0].src, p.images[0].srcSm])
  })
})
