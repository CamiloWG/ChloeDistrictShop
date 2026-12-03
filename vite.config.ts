/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// Modos:
//   production (npm run build)        → sitio público, sin código del admin (check-dist lo verifica).
//   admin      (npm run build:admin)  → panel web para el Worker chloe-admin (SPEC §21). Usa admin/public
//                                       (sin las fotos del catálogo, que se leen desde el sitio público).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  publicDir: mode === 'admin' ? 'admin/public' : 'public',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
}))
