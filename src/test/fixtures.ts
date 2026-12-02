import type { Catalog, Product } from '../catalog/schema'

let n = 0
export function product(overrides: Partial<Product> = {}): Product {
  n++
  return {
    id: `producto-${n}`,
    name: `Producto ${n}`,
    brand: null,
    categoryId: 'chaquetas',
    price: 100000,
    compareAtPrice: null,
    description: '',
    images: [{ src: `images/p${n}.webp`, srcSm: `images/p${n}-sm.webp`, alt: `Foto ${n}`, width: 960, height: 1200 }],
    sizes: [],
    colors: [],
    badge: null,
    status: 'available',
    featured: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    order: n,
    ...overrides,
  }
}

export function catalog(products: Product[], overrides: Partial<Catalog> = {}): Catalog {
  return {
    schemaVersion: 1,
    updatedAt: '2026-12-02T10:00:00.000Z',
    store: {
      name: 'Chloe District',
      currency: 'COP',
      whatsapp: '573000000000',
      instagram: null,
      announcements: [],
      showSoldOut: true,
    },
    categories: [
      { id: 'chaquetas', name: 'Chaquetas', order: 1 },
      { id: 'conjuntos-polo', name: 'Conjuntos polo', order: 2 },
    ],
    products,
    ...overrides,
  }
}
