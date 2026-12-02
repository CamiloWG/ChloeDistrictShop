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
| `npm run admin` | Abre el panel `/admin` (**solo existe en desarrollo**) |
| `npm run build` | Compila a `dist/` y verifica que el admin no se haya colado (`scripts/check-dist.mjs`) |
| `npm run preview` | Sirve `dist/` localmente |
| `npm test` | Pruebas (Vitest) |
| `npm run lint` | Lint (oxlint) |
| `npm run import:photos` | Importa fotos de `Chloe District/` al catálogo (local, reejecutable) |
| `npm run brand:assets` | Regenera logo en trazos, favicon, íconos e imagen para compartir |

## Contenido

El catálogo vive en `public/catalog/catalog.json` + `public/catalog/images/`. El sitio lo carga en tiempo de ejecución: para cambiar productos basta con publicar esa carpeta; no hace falta recompilar. Se edita con el panel local (`npm run admin`), nunca a mano en el hosting.

## Publicación

Cualquier hosting estático con reescritura a `index.html`. Para Hostinger (Apache/LiteSpeed) se incluye `public/.htaccess`. Subir el contenido de `dist/` a `public_html/`. Detalles y automatización: SPEC §12.
