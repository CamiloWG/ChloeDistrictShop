import { describe, expect, it } from 'vitest'
import { discountPercent, formatPrice, normalizeText, slugify, uniqueSlug } from './format'

describe('formatPrice (RF-07)', () => {
  it('formatea pesos colombianos sin decimales', () => {
    const text = formatPrice(189000)
    // El espacio entre "$" y el número puede ser normal o de no separación según ICU.
    expect(text.replace(/\s/g, ' ')).toBe('$ 189.000')
    expect(formatPrice(1250000).replace(/\s/g, ' ')).toBe('$ 1.250.000')
  })

  it('muestra "Consultar precio" cuando no hay precio', () => {
    expect(formatPrice(null)).toBe('Consultar precio')
  })
})

describe('discountPercent', () => {
  it('calcula el descuento redondeado', () => {
    expect(discountPercent(189000, 229000)).toBe(17)
  })
  it('devuelve null si no hay oferta válida', () => {
    expect(discountPercent(100, null)).toBeNull()
    expect(discountPercent(null, 200)).toBeNull()
    expect(discountPercent(200, 100)).toBeNull()
  })
})

describe('normalizeText (RF-03)', () => {
  it('ignora mayúsculas y tildes', () => {
    expect(normalizeText('Pantalón')).toBe(normalizeText('PANTALON'))
    expect(normalizeText('  Café ')).toBe('cafe')
  })
})

describe('slugify / uniqueSlug', () => {
  it('genera slugs válidos', () => {
    expect(slugify('Chaqueta Acolchada Negra')).toBe('chaqueta-acolchada-negra')
    expect(slugify('Buso "Niño" · Edición ñ!')).toBe('buso-nino-edicion-n')
  })
  it('evita colisiones', () => {
    expect(uniqueSlug('Polo', ['polo', 'polo-2'])).toBe('polo-3')
    expect(uniqueSlug('', [])).toBe('producto')
  })
})
