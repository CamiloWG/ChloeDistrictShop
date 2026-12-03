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
 * El panel /admin existe en desarrollo (npm run admin) y en el build del panel web
 * (npm run build:admin → Worker chloe-admin tras Cloudflare Access; SPEC §21).
 * En el build del sitio público (modo "production") Vite reemplaza ambas condiciones por `false`,
 * el bloque se elimina y el módulo del admin no llega a dist/. scripts/check-dist.mjs lo verifica.
 */
if (import.meta.env.DEV || import.meta.env.MODE === 'admin') {
  routes.unshift({
    path: '/admin/*',
    lazy: async () => ({ Component: (await import('../admin/AdminApp')).AdminApp }),
    HydrateFallback: () => <p style={{ padding: 24 }}>Cargando panel…</p>,
  })
}

export const router = createBrowserRouter(routes)
