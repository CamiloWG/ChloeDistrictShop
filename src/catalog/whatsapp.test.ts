import { describe, expect, it } from 'vitest'
import { product } from '../test/fixtures'
import { productOrderMessage, whatsappUrl } from './whatsapp'

describe('WhatsApp (RF-08)', () => {
  const p = product({ name: 'Chaqueta acolchada negra', brand: 'Hugo', price: 289000 })

  it('incluye nombre, marca, talla, color, precio y enlace', () => {
    const message = productOrderMessage({ product: p, size: 'M', color: 'Negro', url: 'https://ejemplo.test/p/x' })
    expect(message).toContain('Chaqueta acolchada negra — Hugo')
    expect(message).toContain('Talla: M')
    expect(message).toContain('Color: Negro')
    expect(message.replace(/\s/g, ' ')).toContain('Precio: $ 289.000')
    expect(message).toContain('https://ejemplo.test/p/x')
  })

  it('omite talla y color si no se eligieron', () => {
    const message = productOrderMessage({ product: p, url: 'u' })
    expect(message).not.toContain('Talla')
    expect(message).not.toContain('Color')
  })

  it('codifica el mensaje y no genera enlace sin número', () => {
    expect(whatsappUrl('573000000000', 'Hola & chao')).toBe('https://wa.me/573000000000?text=Hola%20%26%20chao')
    expect(whatsappUrl(null, 'Hola')).toBeNull()
  })
})
