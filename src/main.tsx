import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import '@fontsource/playfair-display/latin-700.css'
import '@fontsource/playfair-display/latin-700-italic.css'
import '@fontsource/playfair-display/latin-900-italic.css'
import '@fontsource-variable/inter/wght.css'
import './styles/tokens.css'
import './styles/base.css'
import { router } from './app/router'
import { CatalogProvider } from './catalog/CatalogProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CatalogProvider>
      <RouterProvider router={router} />
    </CatalogProvider>
  </StrictMode>,
)
