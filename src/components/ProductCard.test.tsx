import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { CatalogContext, type CatalogContextValue } from '../catalog/CatalogContext'
import type { Product } from '../catalog/schema'
import { catalog, product } from '../test/fixtures'
import { ProductCard } from './ProductCard'

function renderCard(p: Product) {
  const ctx: CatalogContextValue = {
    state: { status: 'ready', catalog: catalog([p]) },
    reload: () => {},
    imageUrl: (src) => `/catalog/${src}`,
    preview: null,
    setPreview: () => {},
  }
  const router = createMemoryRouter([{ path: '/', element: <ProductCard product={p} categoryName="Chaquetas" /> }])
  return render(
    <CatalogContext value={ctx}>
      <RouterProvider router={router} />
    </CatalogContext>,
  )
}

describe('ProductCard', () => {
  it('muestra marca, nombre, enlace al detalle y precio', () => {
    renderCard(product({ id: 'chaqueta', name: 'Chaqueta acolchada', brand: 'Hugo', price: 289000 }))
    expect(screen.getByText('Hugo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chaqueta acolchada' })).toHaveAttribute('href', '/p/chaqueta')
    expect(screen.getByText(/289\.000/)).toBeInTheDocument()
  })

  it('usa la categoría si no hay marca y "Consultar precio" sin precio', () => {
    renderCard(product({ brand: null, price: null }))
    expect(screen.getByText('Chaquetas')).toBeInTheDocument()
    expect(screen.getByText('Consultar precio')).toBeInTheDocument()
  })

  it('muestra el descuento o el agotado', () => {
    const { unmount } = renderCard(product({ price: 189000, compareAtPrice: 229000 }))
    expect(screen.getByText('−17 %')).toBeInTheDocument()
    unmount()
    renderCard(product({ status: 'sold_out' }))
    expect(screen.getByText('Agotado')).toBeInTheDocument()
  })

  it('el corazón alterna favoritos', async () => {
    renderCard(product({ name: 'Polo' }))
    const button = screen.getByRole('button', { name: 'Guardar Polo en favoritos' })
    await userEvent.click(button)
    expect(screen.getByRole('button', { name: 'Quitar Polo de favoritos' })).toHaveAttribute('aria-pressed', 'true')
  })
})
