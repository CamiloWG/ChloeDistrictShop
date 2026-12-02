import { formatPrice } from './format'
import type { Product } from './schema'

interface OrderDetails {
  product: Product
  size?: string | null
  color?: string | null
  url: string
}

/** Mensaje prellenado para pedir un producto por WhatsApp (SPEC RF-08). */
export function productOrderMessage({ product, size, color, url }: OrderDetails): string {
  const lines = [
    'Hola, me interesa este producto de Chloe District:',
    `• ${product.name}${product.brand ? ` — ${product.brand}` : ''}`,
    size ? `• Talla: ${size}` : null,
    color ? `• Color: ${color}` : null,
    `• Precio: ${formatPrice(product.price)}`,
    url,
  ]
  return lines.filter(Boolean).join('\n')
}

export const GENERAL_MESSAGE = 'Hola, vengo del catálogo de Chloe District y quiero hacer una consulta.'

/** Enlace wa.me; devuelve null si la tienda aún no configuró su número. */
export function whatsappUrl(phone: string | null, message: string): string | null {
  if (!phone) return null
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

export function instagramUrl(user: string | null): string | null {
  return user ? `https://www.instagram.com/${user}/` : null
}
