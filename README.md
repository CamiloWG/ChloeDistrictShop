# ChloeDistrictShop

Catálogo web de **Chloe District**: React 19 + Vite, 100 % frontend (sin backend ni servicios externos en tiempo de ejecución).

- Especificación: [`docs/SPEC.md`](docs/SPEC.md)
- Guía para actualizar productos: [`docs/GUIA-ADMIN.md`](docs/GUIA-ADMIN.md)
- Logo y recursos de marca: [`docs/brand/`](docs/brand/)

## Requisitos

Node.js `^20.19.0 || >=22.12.0` (Vite 8).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias |
| `npm run dev` | Sitio en desarrollo en `http://localhost:5173` |
| `npm run admin` | Abre el panel `/admin` en local |
| `npm run build:admin` | Compila el panel web en `admin/dist` para el Worker `chloe-admin` (SPEC §21) |
| `npm run build` | Compila a `dist/` y verifica que el admin no se haya colado (`scripts/check-dist.mjs`) |
| `npm run preview` | Sirve `dist/` localmente |
| `npm test` | Pruebas (Vitest) |
| `npm run lint` | Lint (oxlint) |
| `npm run import:photos` | Importa fotos de `Chloe District/` al catálogo (local, reejecutable) |
| `npm run brand:assets` | Regenera logo en trazos, favicon, íconos e imagen para compartir |

## Contenido

El catálogo vive en `public/catalog/catalog.json` + `public/catalog/images/`. El sitio lo carga en tiempo de ejecución: para cambiar productos basta con publicar esa carpeta; no hace falta recompilar. Se edita con el panel local (`npm run admin`), nunca a mano en el hosting.

## Publicación (Cloudflare Pages)

Proyecto de Cloudflare Pages conectado a este repositorio: cada push a `main` compila y publica.

| Ajuste | Valor |
|---|---|
| Build command | `npm run build` |
| Build output directory | `dist` |
| Variable de entorno `SITE_URL` (Production) | `https://<tu-dominio>` sin barra final (obligatoria) |
| Node | lo fija `.node-version` |

El build genera además las meta para compartir enlaces y una página estática por producto (`scripts/prerender-meta.mjs`). Cabeceras en `public/_headers`. Dominio propio y verificaciones: SPEC §12.

## Panel web (`admin.chloedistrict.com`)

Worker de Cloudflare `chloe-admin` (`admin/`) detrás de Cloudflare Access: sirve el panel compilado y una API (`/api/*`) que verifica la credencial de Access y publica con una GitHub App en un solo commit. Configuración, secretos y checklist de producción: SPEC §21.

