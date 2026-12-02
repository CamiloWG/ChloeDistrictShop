import { z } from 'zod'

/** Modelo de datos del catálogo (SPEC §7). Fuente de verdad: public/catalog/catalog.json */

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'Única'] as const
export const PRODUCT_STATUSES = ['available', 'sold_out', 'hidden'] as const

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones (sin tildes)')
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Usa un color #RRGGBB')
const isoDate = z.iso.datetime({ offset: true })
const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label}: mínimo ${min} caracteres`)
    .max(max, `${label}: máximo ${max} caracteres`)

export const sizeSchema = z.enum(SIZES)

export const imageSchema = z.object({
  src: z.string().min(1),
  srcSm: z.string().min(1),
  alt: trimmed(1, 160, 'Texto alternativo'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})

export const colorSchema = z.object({
  name: trimmed(1, 30, 'Nombre del color'),
  hex: hexColor,
})

export const productSchema = z
  .object({
    id: slug,
    name: trimmed(3, 80, 'Nombre'),
    brand: trimmed(1, 40, 'Marca').nullable(),
    categoryId: slug,
    price: z.number().int('El precio debe ser un número entero').positive('El precio debe ser mayor que 0').nullable(),
    compareAtPrice: z.number().int().positive().nullable(),
    description: z.string().max(600, 'Descripción: máximo 600 caracteres'),
    images: z.array(imageSchema).max(8, 'Máximo 8 fotos'),
    sizes: z.array(sizeSchema),
    colors: z.array(colorSchema).max(8, 'Máximo 8 colores'),
    badge: trimmed(1, 20, 'Etiqueta').nullable(),
    status: z.enum(PRODUCT_STATUSES),
    featured: z.boolean(),
    createdAt: isoDate,
    order: z.number().int(),
  })
  .superRefine((p, ctx) => {
    if (p.compareAtPrice != null && (p.price == null || p.compareAtPrice <= p.price)) {
      ctx.addIssue({
        code: 'custom',
        path: ['compareAtPrice'],
        message: 'El precio anterior debe ser mayor que el precio actual',
      })
    }
    if (p.images.length === 0 && p.status !== 'hidden') {
      ctx.addIssue({
        code: 'custom',
        path: ['images'],
        message: 'Un producto visible necesita al menos una foto (o márcalo como oculto)',
      })
    }
  })

export const categorySchema = z.object({
  id: slug,
  name: trimmed(1, 40, 'Nombre de la categoría'),
  order: z.number().int(),
})

export const storeSchema = z.object({
  name: z.literal('Chloe District'),
  currency: z.literal('COP'),
  whatsapp: z
    .string()
    .regex(/^\d{8,15}$/, 'WhatsApp: solo dígitos con indicativo de país, sin "+" (p. ej. 57XXXXXXXXXX)')
    .nullable(),
  instagram: z
    .string()
    .regex(/^[A-Za-z0-9._]{1,30}$/, 'Instagram: usuario sin "@"')
    .nullable(),
  announcements: z.array(trimmed(1, 60, 'Anuncio')).max(5, 'Máximo 5 anuncios'),
  showSoldOut: z.boolean(),
})

export const catalogSchema = z
  .object({
    schemaVersion: z.literal(1),
    updatedAt: isoDate,
    store: storeSchema,
    categories: z.array(categorySchema),
    products: z.array(productSchema),
  })
  .superRefine((c, ctx) => {
    const categoryIds = new Set<string>()
    c.categories.forEach((cat, i) => {
      if (categoryIds.has(cat.id)) {
        ctx.addIssue({ code: 'custom', path: ['categories', i, 'id'], message: `Categoría repetida: ${cat.id}` })
      }
      categoryIds.add(cat.id)
    })
    const productIds = new Set<string>()
    c.products.forEach((p, i) => {
      if (productIds.has(p.id)) {
        ctx.addIssue({ code: 'custom', path: ['products', i, 'id'], message: `Producto repetido: ${p.id}` })
      }
      productIds.add(p.id)
      if (!categoryIds.has(p.categoryId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['products', i, 'categoryId'],
          message: `La categoría "${p.categoryId}" no existe`,
        })
      }
    })
  })

export type Size = z.infer<typeof sizeSchema>
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]
export type ProductImage = z.infer<typeof imageSchema>
export type ProductColor = z.infer<typeof colorSchema>
export type Product = z.infer<typeof productSchema>
export type Category = z.infer<typeof categorySchema>
export type Store = z.infer<typeof storeSchema>
export type Catalog = z.infer<typeof catalogSchema>

/** Convierte los errores de Zod en mensajes legibles, con el nombre del producto cuando aplica. */
export function describeIssues(error: z.ZodError, data?: unknown): string[] {
  const catalog = (data ?? {}) as Partial<Catalog>
  return error.issues.map((issue) => {
    const [root, index, ...rest] = issue.path
    if (root === 'products' && typeof index === 'number') {
      const name = catalog.products?.[index]?.name ?? `#${index + 1}`
      return `Producto "${name}"${rest.length ? ` (${rest.join('.')})` : ''}: ${issue.message}`
    }
    if (root === 'categories' && typeof index === 'number') {
      const name = catalog.categories?.[index]?.name ?? `#${index + 1}`
      return `Categoría "${name}": ${issue.message}`
    }
    const path = issue.path.join('.')
    return path ? `${path}: ${issue.message}` : issue.message
  })
}
