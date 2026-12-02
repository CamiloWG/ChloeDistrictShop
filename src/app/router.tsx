import { createBrowserRouter, type RouteObject } from 'react-router'
import { FavoritesPage } from '../pages/FavoritesPage'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProductPage } from '../pages/ProductPage'
import { RootLayout } from './RootLayout'

const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: HomePage },
      { path: 'p/:id', Component: ProductPage },
      { path: 'favoritos', Component: FavoritesPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

/*
 * El panel /admin existe SOLO en desarrollo (SPEC §6.1, D-01).
 * Vite reemplaza import.meta.env.DEV por `false` al compilar, el bloque se elimina y
 * el módulo del admin no llega a dist/. scripts/check-dist.mjs lo verifica en cada build.
 */
if (import.meta.env.DEV) {
  routes.unshift({
    path: '/admin/*',
    lazy: async () => ({ Component: (await import('../admin/AdminApp')).AdminApp }),
    HydrateFallback: () => <p style={{ padding: 24 }}>Cargando panel…</p>,
  })
}

export const router = createBrowserRouter(routes)
