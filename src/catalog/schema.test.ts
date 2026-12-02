import { describe, expect, it } from 'vitest'
import { catalog, product } from '../test/fixtures'
import { catalogSchema, describeIssues } from './schema'
import projectCatalog from '../../public/catalog/catalog.json?raw'

describe('catalogSchema', () => {
  it('acepta un catálogo válido', () => {
    expect(catalogSchema.safeParse(catalog([product()])).success).toBe(true)
  })

  it('el catalog.json del proyecto es válido', () => {
    const data: unknown = JSON.parse(projectCatalog)
    const result = catalogSchema.safeParse(data)
    if (!result.success) console.error(describeIssues(result.error, data))
    expect(result.success).toBe(true)
  })

  it('rechaza ids repetidos y categorías inexistentes', () => {
    const data = catalog([product({ id: 'x' }), product({ id: 'x', categoryId: 'no-existe' })])
    const result = catalogSchema.safeParse(data)
    expect(result.success).toBe(false)
    const messages = describeIssues(result.error!, data).join('\n')
    expect(messages).toContain('Producto repetido: x')
    expect(messages).toContain('La categoría "no-existe" no existe')
  })

  it('exige precio anterior mayor que el precio y foto en productos visibles', () => {
    const data = catalog([product({ price: 100, compareAtPrice: 90 }), product({ images: [] })])
    const messages = describeIssues(catalogSchema.safeParse(data).error!, data).join('\n')
    expect(messages).toContain('El precio anterior debe ser mayor')
    expect(messages).toContain('necesita al menos una foto')
  })

  it('permite productos ocultos sin foto', () => {
    expect(catalogSchema.safeParse(catalog([product({ images: [], status: 'hidden' })])).success).toBe(true)
  })

  it('valida el formato de WhatsApp', () => {
    const bad = catalog([])
    bad.store.whatsapp = '+57 300 000 0000'
    expect(catalogSchema.safeParse(bad).success).toBe(false)
  })
})
