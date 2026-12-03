# Chloe District — Catálogo web · SPEC

| | |
|---|---|
| **Estado** | **v1.0 en producción** — sitio en Cloudflare Pages; panel web validado en una rama de pruebas y en paso a `main` (§21.5) |
| **Fecha** | 2026-12-02 |
| **Responsable** | Camilo Madero |
| **Repositorio** | `github.com/CamiloWG/ChloeDistrictShop` |
| **Vista previa del diseño** | [`docs/design-preview.html`](./design-preview.html) (abrir en el navegador) |

Convención: **[D-xx]** remite a una decisión tomada (§15.1); **[P-xx]** a un pendiente que no bloquea el inicio (§15.2); **[Verificar]** marca algo que no he podido comprobar y debe confirmarse en la fase indicada.

---

## 1. Objetivo

Construir una página web tipo catálogo para **Chloe District** donde cualquier visitante vea los productos (ropa) con fotos, marca, precio, tallas y colores, y pueda pedir un producto por WhatsApp. Debe ser llamativa, agradable, responsive, llevar el logo *Chloe District* y funcionar **exclusivamente en el frontend**.

Quien mantiene el catálogo (el desarrollador o el dueño, cada uno desde su computador) debe poder **agregar, editar y eliminar productos** sin tocar código y **sin que exista un panel de administración público** (§6).

## 2. Alcance

**Incluye (v1)**

- Catálogo público: inicio, listado por categorías, búsqueda, filtros (incluida la marca), orden y detalle de producto.
- Pedido por WhatsApp con mensaje prellenado (enlace `wa.me`; es un enlace, no una integración).
- Favoritos guardados en el dispositivo del visitante.
- Panel `/admin` **solo local**: no forma parte del build publicado [D-01].
- Script local de importación inicial de las fotos de `Chloe District/`.
- Logo definitivo y recursos de marca (favicon, ícono, imagen para compartir) [D-03].
- Vista previa al compartir enlaces del inicio y de cada producto (Open Graph y Twitter Cards generados en el build, §12.2).
- Diseño responsive, accesible (WCAG 2.2 AA) y con la identidad visual de la §8.

**No incluye (v1)**

- Carrito, checkout, pagos, inventario por unidades, cuentas de usuario.
- Backend, base de datos, CMS, Firebase, Google Sheets o cualquier API propia o de terceros en tiempo de ejecución.
- Modo oscuro conmutable (la marca ya usa secciones oscuras; se puede evaluar en v2).

## 3. Restricción "solo frontend": qué significa aquí

1. El sitio publicado es un **build estático** (HTML + JS + CSS + JSON + imágenes) servido por un hosting estático. Servir archivos no es un backend.
2. No hay servidor propio, ni base de datos, ni servicios externos que el sitio consulte en tiempo de ejecución. Las fuentes tipográficas se empaquetan con el sitio (no se cargan desde Google Fonts).
3. Las herramientas que corren **solo en el computador de quien desarrolla o edita** (Vite, el panel `/admin`, el script de importación, los tests) no forman parte del sitio publicado.
4. **Consecuencia inevitable:** sin backend, un cambio en el catálogo no llega solo a los visitantes. Siempre hay un paso de **publicar** (subir los archivos actualizados al hosting). La §6 lo reduce a guardar, hacer commit y push; con el despliegue automático de la §12.3, el push basta.

## 4. Inventario observado en `Chloe District/`

Revisé las 65 fotos: JPEG de 1080 a 1600 px de lado mayor, 22 MB en total. La carpeta está en `.gitignore`, así que **no está versionada**; las imágenes optimizadas que use la web sí se versionan en `public/catalog/images/`.

Categorías confirmadas [D-06]:

| Carpeta / archivo | Fotos | Contenido observado | Categoría |
|---|---|---|---|
| `𝐂𝐇𝐀𝐋𝐄𝐂𝐎 1/2/3.jpeg` (raíz) | 3 | Chalecos acolchados negro y oliva | Chalecos |
| `𝑪𝑯𝑨𝑸𝑼𝑬𝑻𝑨 𝑻𝑶𝑷 𝑸𝑼𝑨𝑳𝑰𝑻𝒀 1/2.jpeg` (raíz) | 2 | Chaquetas acolchadas (puffer) negras | Chaquetas |
| `𝐆𝐋𝐎𝐁𝐎 𝐒𝐔𝐏𝐑𝐄𝐌𝐄.jpeg` (raíz) | 1 | Pieza promocional vertical con texto | Accesorios (sin foto hasta tener una propia [D-07]) |
| `ᴄʜᴀǫᴜᴇᴛᴀ ʀᴏᴍᴘᴇ ᴠɪᴇɴᴛᴏꜱ/` | 7 | Rompevientos con capota | Rompevientos |
| `𝐂𝐡𝐚𝐪𝐮𝐞𝐭𝐚 𝐭𝐨𝐩 𝐪𝐮𝐚𝐥𝐢𝐭𝐲/` | 9 | Hoodies con cremallera | Hoodies |
| `𝐵𝑢𝑠𝑜 𝑐𝑢𝑒𝑙𝑙𝑜 𝑟𝑒𝑑𝑜𝑛𝑑𝑜 - 𝑐𝑎𝑝𝑜𝑡𝑎 𝑦 𝑐ℎ𝑎𝑞𝑢𝑒𝑡𝑎/` | 11 | Busos cuello redondo, cuello polo y chaquetas deportivas | Busos |
| `WhatsApp Unknown 2026-12-02 at 2.20.07 PM/` | 4 | Camisas polo estampadas y de cuadros | Polos |
| `ᴄᴏɴᴊᴜɴᴛᴏ ᴘᴀɴᴛᴀʟᴏɴ - ᴄᴀᴍɪꜱᴀ ᴘᴏʟᴏ/` | 7 | Conjuntos polo + pantalón | Conjuntos polo |
| `𝐂𝐎𝐍𝐉𝐔𝐍𝐓𝐎𝐒/` | 21 | 13 conjuntos camiseta + short en rack; 8 imágenes de proveedor | Conjuntos |

**Observaciones que afectan el producto**

- **Estilo fotográfico consistente**: rack metálico negro, pared de listones beige/gris, piso claro y luz cálida. La paleta de la §8 sale de aquí.
- **Excluidas de la importación** [D-07]: las 8 fotos de proveedor de `𝐂𝐎𝐍𝐉𝐔𝐍𝐓𝐎𝐒/` (collages con texto en chino, logos tachados o modelos de terceros: `12.32.35 PM (2)`, `(3)`, `(4)`; `12.32.36 PM`, `(1)`, `(2)`, `(3)`, `(4)`) y `𝐆𝐋𝐎𝐁𝐎 𝐒𝐔𝐏𝐑𝐄𝐌𝐄.jpeg`. Se pueden agregar desde el admin cuando haya fotos propias.
- Muchas fotos muestran **el mismo modelo en 2–4 colores**. Regla de importación: **1 foto = 1 producto con sus colores**; si dos fotos son el mismo producto, se fusionan desde el admin.
- Las proporciones (ancho/alto) van de 0,56 a 2,06. La tarjeta recorta a 4:5; el detalle muestra la foto completa (§8.6).
- No hay **precios, tallas ni marcas** en el material. No se inventan: se importan como "Consultar precio", sin tallas y sin marca, y se completan en el admin [D-08][P-03].

## 5. Stack técnico

Versiones consultadas en el registro de npm el 2026-12-02. Se fijan con `package-lock.json` al hacer el scaffolding.

| Pieza | Elección | Versión verificada | Motivo |
|---|---|---|---|
| UI | React + React DOM | 19.3.1 (`latest`) | Requisito: última estable |
| Build / dev server | Vite, plantilla `react-ts` de `create-vite` 9.4.0 | ^8.4 | SPA con build estático |
| Lenguaje | TypeScript | ~7.0.2 (la que fija la plantilla) | Tipos para el modelo de datos |
| Lint | oxlint (incluido en la plantilla) | ^1.94 | Viene con la plantilla |
| Enrutado | React Router | 8.5.x | Rutas limpias y compartibles. **[Verificar en F0]** API de v8 en la doc oficial |
| Validación de datos | Zod | 4.6.x | Valida `catalog.json` al cargar y antes de guardar |
| Borrador del admin | idb-keyval (IndexedDB) | 6.3.0 | Borrador e imágenes en el navegador |
| Exportación .zip | fflate | 0.8.3 | Paquete JSON + imágenes desde el navegador |
| Tipografías | `@fontsource/playfair-display`, `@fontsource-variable/inter` | 5.3.0 | Autoalojadas; licencia SIL OFL 1.1 (comprobada en su `package.json`) |
| Estilos | CSS Modules + variables CSS (tokens) | — | Control total del look editorial sin dependencias |
| Estado | Estado de React + contexto; filtros en la URL | — | No justifica una librería de estado |
| Tests | Vitest + Testing Library (+ jest-dom, user-event, jsdom) | 5.1.x / 16.3.x (+ 8.0 / 14.6 / 31.0) | Lógica de filtros, esquema y componentes |
| E2E (fase 5) | Playwright | 1.65.x | Flujos críticos en móvil y escritorio |
| Recursos de marca | opentype.js + sharp + `@fontsource/inter` estático (devDependencies) | 2.0.0 / 0.35.6 / 5.3.0 | Logo en trazos, favicon, íconos e imagen para compartir. opentype.js no lee WOFF2 ni fuentes variables, por eso el Inter estático en `.woff` |
| Importación inicial | sharp (devDependency) | 0.35.6 | Convertir las fotos a WebP; no se publica |

Node: Vite exige `^20.19.0 || >=22.12.0`. El computador del desarrollador tiene v26.13.1.

## 6. Gestión de productos

### 6.1 Decisión [D-01]

- El panel `/admin` existe **solo en desarrollo local** (`npm run admin`). El build de producción **no contiene su código**: la ruta se registra únicamente bajo `import.meta.env.DEV`, que Vite reemplaza por `false` al compilar, y la importación diferida se elimina. En producción, `/admin` muestra la página 404.
- Un control automático después del build (`scripts/check-dist.mjs`) hace fallar `npm run build` si en `dist/` aparece la marca `CD_ADMIN_BUNDLE` (constante exportada por el módulo del admin).
- Pueden editar **el desarrollador y el dueño**, cada uno desde su computador con una copia del repositorio (§6.5).
- **Fuente de verdad: el repositorio git.** Nunca se editan archivos directamente en el hosting; si se hace, el siguiente despliegue los sobrescribe (R-09).

Opciones descartadas: Google Sheets, CMS, Firebase o Supabase (son servicios externos); commit con la API de GitHub desde el navegador (servicio y token expuesto en el cliente); panel público con contraseña (en un sitio solo-frontend la contraseña quedaría en el JavaScript público).

### 6.2 Arquitectura de contenido

- `public/catalog/catalog.json` + `public/catalog/images/*.webp`, versionados en git.
- El sitio **carga el JSON en tiempo de ejecución** (`fetch` relativo a `import.meta.env.BASE_URL`, `cache: 'no-cache'`). Las páginas estáticas con meta para compartir sí se generan en el build (§12.2); con la integración Git cada push recompila, así que no hay pasos extra.
- El JSON se valida con Zod al cargar. Si falla, el sitio muestra un error amable con "Reintentar" y deja el detalle en la consola.

```mermaid
flowchart LR
  subgraph Local["Computador de quien edita (desarrollador o dueño)"]
    A["/admin · npm run admin"] <-->|borrador e imágenes| I[(IndexedDB)]
    A -->|"Guardar en el proyecto" o .zip| R[public/catalog/ del repo]
  end
  R -->|commit + push| G[GitHub]
  G -->|build automático §12| H[Cloudflare Pages]
  H -->|HTML con meta + catalog.json + imágenes| S[Sitio público]
```

### 6.3 Rutina de edición y publicación

0. **Traer la última versión**: `git pull` (en GitHub Desktop: *Fetch origin* → *Pull*).
1. **Abrir el panel**: `npm run admin` (ejecuta `vite --open /admin`; Vite sirve por defecto en `http://localhost:5173`). Usar Chrome o Edge para guardar directo en el proyecto.
2. **Cargar**: arranca con `public/catalog/catalog.json` del repo. Si hay un borrador en IndexedDB, ofrece restaurarlo. Banner fijo: "Borrador · N cambios sin guardar".
3. **Gestionar**:
   - Productos: crear, editar, duplicar, ocultar, marcar agotado, eliminar (con confirmación) y reordenar dentro de la categoría.
   - Categorías: crear, renombrar, reordenar y eliminar (solo si está vacía).
   - **Ajustes de tienda**: WhatsApp de pedidos, Instagram, textos de la barra de anuncios y si se muestran los agotados.
   - Búsqueda y filtro por categoría, marca y estado dentro del panel.
4. **Imágenes**: arrastrar o seleccionar fotos (máx. 15 MB cada una). El navegador:
   - respeta la orientación EXIF (`createImageBitmap(file, { imageOrientation: 'from-image' })`);
   - genera versiones de 1200 px (lado mayor) y 480 px en WebP con calidad ≈ 0,82 (`canvas.toBlob`). Si el `blob.type` devuelto no es `image/webp`, usa JPEG 0,85;
   - nombra los archivos con un hash corto del contenido (`crypto.subtle.digest`), para que una foto reemplazada nunca se sirva desde la caché vieja;
   - exige texto alternativo y permite reordenar (la primera es la portada) y eliminar.
5. **Vista previa**: "Ver como cliente" renderiza el catálogo público con el borrador aplicado.
6. **Guardar** (valida con Zod; si hay errores, los lista y no guarda). Antes muestra un resumen: creados / editados / eliminados / imágenes nuevas / imágenes huérfanas.
   - **"Guardar en el proyecto"** (Chrome/Edge de escritorio, File System Access API): se elige una vez la carpeta `public/catalog/`. Escribe `catalog.json` y las imágenes nuevas, y ofrece borrar las huérfanas. Si el `updatedAt` del archivo en disco cambió desde que se cargó, avisa antes de sobrescribir.
   - **"Descargar paquete (.zip)"** (cualquier navegador): para descomprimir sobre `public/catalog/`.
   - Firefox y Safari no soportan la escritura directa y sus fabricantes tienen postura negativa ([caniuse](https://caniuse.com/mdn-api_window_showdirectorypicker), [web-features](https://web-platform-dx.github.io/web-features-explorer/features/file-system-access)); por eso existe el .zip.
7. **Publicar**: commit + push de `public/catalog/` a `main`. Cloudflare Pages compila y publica solo en pocos minutos, y el build regenera también las páginas de producto y las imágenes para compartir (§12.2).
8. **Respaldo**: "Importar" un `.zip`/`.json` exportado antes; "Descartar borrador".

### 6.4 Seguridad

- El panel no se publica (§6.1), así que no hay superficie de administración en internet.
- El sitio público no recibe datos de nadie (no hay formularios ni API); solo lee archivos estáticos.
- No hay secretos en el repositorio. Cloudflare Pages se conecta a GitHub con su integración; `SITE_URL` no es un secreto.

### 6.5 Configuración única del computador del dueño

Se hace una sola vez, con apoyo del desarrollador. El paso a paso queda en `docs/GUIA-ADMIN.md` (entregable de F4).

1. Instalar Node.js LTS (≥ 22.12) y GitHub Desktop.
2. Darle acceso al repositorio en GitHub (como colaborador, si el repo es privado) y clonarlo con GitHub Desktop.
3. En la carpeta del proyecto: `npm install`.
4. Probar la rutina de la §6.3 de punta a punta con un cambio pequeño.

## 7. Modelo de datos

```ts
type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL' | 'Única';

interface Catalog {
  schemaVersion: 1;
  updatedAt: string;               // ISO 8601; lo fija el admin al guardar
  store: {
    name: 'Chloe District';
    currency: 'COP';               // [D-04]
    whatsapp: string | null;       // formato internacional sin "+": "57XXXXXXXXXX" [P-01]
    instagram: string | null;      // usuario sin "@" [P-01]
    announcements: string[];       // 0–5 textos de ≤ 60 caracteres para la barra superior
    showSoldOut: boolean;          // true: agotados visibles al final; false: ocultos
  };
  categories: Category[];
  products: Product[];
}

interface Category {
  id: string;                      // slug único: "chaquetas"
  name: string;                    // "Chaquetas"
  order: number;
}

interface Product {
  id: string;                      // slug único, inmutable tras crearse
  name: string;                    // 3–80 caracteres
  brand: string | null;            // ≤ 40 caracteres [D-05]
  categoryId: string;              // debe existir en categories
  price: number | null;            // COP entero > 0; null = "Consultar precio"
  compareAtPrice: number | null;   // precio anterior; debe ser > price
  description: string;             // 0–600 caracteres, texto plano
  images: ProductImage[];          // 0–8 (0 solo si status = 'hidden'); la primera es la portada
  sizes: Size[];                   // vacío = no aplica (p. ej. accesorios)
  colors: { name: string; hex: string }[];  // 0–8
  badge: string | null;            // texto libre ≤ 20: "Nuevo", "Últimas unidades"
  status: 'available' | 'sold_out' | 'hidden';
  featured: boolean;               // aparece en "Destacados" y en el hero
  createdAt: string;               // ISO 8601; ordena "Más nuevos"
  order: number;                   // orden manual dentro de la categoría
}

interface ProductImage {
  src: string;                     // "images/chaqueta-acolchada-negra-3f9a1c2b.webp" (relativo a /catalog/)
  srcSm: string;                   // versión de 480 px
  alt: string;                     // obligatorio
  width: number;                   // del archivo de 1200 px; evita saltos de layout
  height: number;
}
```

Reglas:

- IDs en minúsculas, sin tildes, con guiones. Imágenes: `{productId}-{hash8}.webp` y `{productId}-{hash8}-sm.webp`.
- `hidden` no aparece en el sitio público pero se conserva.
- **Marca**: texto libre. El admin sugiere las marcas ya usadas y advierte si una nueva solo difiere en mayúsculas o tildes de una existente ("HUGO" frente a "Hugo"). Filtros y búsqueda comparan sin distinguir mayúsculas ni tildes.
- Peso estimado del JSON con unos 60 productos: decenas de KB.

## 8. Diseño visual

### 8.1 Concepto: "Editorial de distrito"

Una revista de moda urbana: fondo hueso cálido, tipografía serif en itálica con mucho contraste, bloques negros y un rojo intenso como único acento llamativo. La fotografía del producto manda; la interfaz la enmarca.

Dos fuentes de evidencia:

1. **Las fotos**: extraje los colores dominantes de las 65 imágenes (cuantización por imagen y agregado). Predominan el negro de prendas y racks (`#0C0C0C`, `#242424`), los beige/arena de pared y piso (`#B49C84`, `#CCB49C`, `#E4CC9C`) y oliva/taupe (`#84846C`, `#6C6C54`).
2. **La voz de la marca**: los nombres de carpeta usan serif en negrita (𝐂𝐇𝐀𝐋𝐄𝐂𝐎), serif itálica (𝑪𝑯𝑨𝑸𝑼𝑬𝑻𝑨) y versalitas (ᴄʜᴀǫᴜᴇᴛᴀ). La tipografía traslada ese gusto a la web.

### 8.2 Paleta

Contraste calculado con la fórmula de luminancia relativa de WCAG 2.x.

| Token | Hex | Uso | Contraste verificado |
|---|---|---|---|
| `--cd-ink` | `#111111` | Texto principal, barra de anuncios, hero, footer, botón secundario | 17,07:1 sobre `bone` |
| `--cd-bone` | `#F7F3EC` | Fondo general; texto sobre `ink` y `red` | 6,25:1 sobre `red` |
| `--cd-sand-100` | `#EFE6D8` | Fondo de tarjetas e imágenes, superficies | `ink` sobre él: 15,27:1 |
| `--cd-sand-300` | `#D9C7AB` | Bordes y separadores (decorativo, nunca texto) | 1,49:1 sobre `bone` → solo decorativo |
| `--cd-taupe` | `#6B6155` | Texto secundario: categoría, metadatos | 5,48:1 sobre `bone`; 4,90:1 sobre `sand-100` |
| `--cd-red` | `#B3122B` | **Acento**: CTA principal, ofertas, chip activo, precio rebajado | 6,25:1 como texto sobre `bone`; `bone` sobre él 6,25:1 |
| `--cd-brass` | `#B08A4E` | Detalles de lujo **solo sobre fondos oscuros** | 5,93:1 sobre `ink`; 2,88:1 sobre `bone` → no usar ahí |
| `--cd-brass-700` | `#8A6A36` | Variante de `brass` para texto sobre fondo claro | 4,53:1 sobre `bone` |
| `--cd-olive` | `#5C5C43` | Badge "Nuevo" (con texto `bone`) | `bone` sobre él: 6,19:1 |

Regla de uso: 70 % hueso/arena, 20 % tinta, ≤ 10 % rojo. El rojo va en lo que se toca (CTA, filtros activos) y en ofertas, no en decoración.

### 8.3 Tipografía

| Rol | Fuente | Estilo |
|---|---|---|
| Logo, titulares, nombre en detalle | Playfair Display | 700/900, itálica para énfasis |
| Interfaz y texto | Inter (variable) | 400–600 |
| Etiquetas / *eyebrows* (marca, categoría) | Inter | 600, mayúsculas, `letter-spacing: .22em`, 11–12 px (efecto versalitas) |
| Precios | Inter | 600, `font-variant-numeric: tabular-nums` |

Escala fluida: display `clamp(2.5rem, 6vw + 1rem, 6rem)`; H2 `clamp(1.75rem, 2.5vw + 1rem, 2.75rem)`; cuerpo `1rem / 1.55`; pequeño `0.8125rem`.

### 8.4 Logo *Chloe District* (definitivo) [D-03]

No existe un logo oficial; este es el logo de la marca. Se ve en la sección 01 de la vista previa.

**Construcción** (`fs` = tamaño de "Chloe"):

| Versión | Uso | Construcción |
|---|---|---|
| Horizontal | Header, documentos | "Chloe" en Playfair Display 900 itálica, tracking −0,01em · filete vertical de 1 px, alto 0,8 fs, opacidad 45 %, separado 0,45 fs a cada lado · "DISTRICT" en Inter 600 a 0,38 fs, mayúsculas, tracking 0,42em |
| Apilada | Hero, footer, redes | "Chloe" · debajo, a 0,1 fs, "DISTRICT" en Inter 600 a 0,15 fs, con las letras repartidas al ancho exacto de "Chloe" |
| Monograma "CD" | Favicon, ícono de app, avatar | "CD" en Playfair Display 900 itálica, tracking −0,08em, sobre cuadrado `ink`; filete interior `brass` de 1 px con margen del 6,5 % (se omite por debajo de 32 px) |

**Reglas**: tinta sobre hueso/arena o hueso sobre tinta; en la versión oscura, "DISTRICT" va en `brass`. Nunca directamente sobre fotos. Área de respeto de 0,5 fs alrededor. Tamaños mínimos: horizontal 96 px de ancho; monograma 16 px. Ambas fuentes tienen licencia SIL OFL 1.1, que permite usarlas en un logotipo.

**Entregables (F0)**:

- `src/components/Logo.tsx`: variantes `horizontal`, `stacked` y `monogram`, con texto vivo (las fuentes van empaquetadas) y `aria-label="Chloe District"`.
- `scripts/build-brand-assets.mjs` (opentype.js + sharp): convierte el texto en trazos a partir de los `.woff` de `@fontsource` y genera:
  - `docs/brand/`: SVG maestros de las tres versiones, en claro y oscuro;
  - `public/favicon.svg`;
  - `public/apple-touch-icon.png` (180 px) y `public/icon-512.png`;
  - `public/og-image.jpg` (1200 × 630): la vista previa al compartir el enlace del sitio.

### 8.5 Estructura de páginas

**Inicio / catálogo (`/`)**

1. Barra de anuncios (tinta, texto hueso, separadores `brass`) con desplazamiento suave; textos desde `store.announcements`. Si está vacía, no se muestra.
2. Header *sticky*: logo, buscador, favoritos (con contador) y WhatsApp.
3. Hero en bloque tinta: titular serif grande con una palabra en itálica roja, subtítulo, CTA "Ver catálogo" (rojo) y "Escríbenos" (contorno), y un collage de 3 productos destacados en marcos tipo polaroid ligeramente rotados.
4. Mosaico de categorías: tarjetas con foto y nombre grande en serif.
5. Barra de categorías *sticky* (chips desplazables con contador) + barra de herramientas: n.º de resultados, orden y botón "Filtros".
6. Grilla de productos.
7. Footer tinta: logo apilado, enlaces, redes y aviso de pedidos por WhatsApp.

**Detalle (`/p/:id`)**: galería (desliza en móvil con `scroll-snap`, miniaturas en escritorio, pantalla completa al tocar), marca, nombre en serif, precio (y precio anterior tachado), colores, tallas, descripción, CTA "Pedir por WhatsApp" (mensaje con producto, marca, talla, color y enlace), compartir (Web Share API; si no existe, copiar el enlace) y "También te puede gustar" (misma categoría). La ruta de migas muestra la categoría.

**Favoritos (`/favoritos`)**: grilla de favoritos del dispositivo o estado vacío con CTA.

**404**: página con el logo, mensaje y enlace al catálogo. También responde a `/admin` en producción.

### 8.6 Componentes clave

- **Tarjeta de producto**: imagen 4:5 (`object-fit: cover`) sobre `sand-100`; en escritorio, al pasar el cursor hace *crossfade* a la segunda foto y un zoom de 1,03; badge arriba a la izquierda (tinta; rojo si es oferta; oliva si es "Nuevo"); corazón arriba a la derecha. Debajo: *eyebrow* con la **marca** (o la categoría si no tiene), nombre, precio y puntos de color. Agotado: imagen desaturada y badge "Agotado".
- **Chips de categoría**: contorno tinta; activo en rojo con texto hueso.
- **Botones**: principal rojo/hueso; secundario tinta/hueso; terciario solo texto, subrayado `brass-700`. Esquinas rectas (radio 2 px), más editorial que redondeado.
- **Filtros**: en móvil, *bottom sheet*; en escritorio, panel lateral. Marca, talla, color, rango de precio, "solo disponibles" y "limpiar".
- **Estados**: *skeleton* con brillo arena durante la carga, vacío con ilustración tipográfica, error con "Reintentar".
- **Botón flotante de WhatsApp** en móvil (tinta, ícono hueso). Oculto si `store.whatsapp` es `null`.
- **Íconos**: set mínimo en SVG en línea (búsqueda, corazón, WhatsApp, filtro, cerrar, flechas, compartir).

### 8.7 Movimiento

Transiciones de 150–300 ms con `cubic-bezier(.2,.7,.2,1)`; entrada escalonada de tarjetas al hacer scroll (`IntersectionObserver`); View Transitions API del navegador como mejora progresiva entre listado y detalle. Todo se desactiva con `prefers-reduced-motion: reduce`.

## 9. Responsive

Mobile-first. Contenedor máximo de 1440 px.

| Rango | Grilla | Margen lateral | Header | Filtros | Detalle |
|---|---|---|---|---|---|
| < 640 px | 2 columnas, separación 12 px | 16 px | Logo + íconos; buscador desplegable | *Bottom sheet* | Página completa, galería deslizable, CTA fijo abajo |
| 640–1023 px | 3 columnas | 24 px | Buscador visible | Panel lateral | 1 columna con galería grande |
| ≥ 1024 px | 4 columnas (5 desde 1440 px) | 40 px | Completo | Panel lateral | 2 columnas: galería 7/12, info *sticky* 5/12 |

Objetivos táctiles ≥ 44 × 44 px (40 px en el header por debajo de 380 px, donde también se compacta el tracking de "DISTRICT"). Sin scroll horizontal de página desde 320 px; los chips sí se desplazan dentro de su barra.

## 10. Requisitos funcionales del sitio público

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RF-01 | Listar productos `available` y `sold_out` (estos al final si `showSoldOut`); nunca `hidden` | Un producto `hidden` no aparece en ninguna vista pública |
| RF-02 | Filtrar por categoría | Al tocar un chip, la grilla y el contador se actualizan sin recargar |
| RF-03 | Buscar en nombre, marca, descripción y categoría, sin distinguir mayúsculas ni tildes | "BUSOS" encuentra "Busos"; "pantalon" encuentra "Pantalón"; "hugo" encuentra los productos de marca "Hugo" |
| RF-04 | Filtros de marca, talla, color, rango de precio y "solo disponibles" | Combinables; "Limpiar" restablece todo; el filtro de marca solo lista marcas con productos visibles |
| RF-05 | Orden: destacados (por defecto), más nuevos, precio ↑, precio ↓ | Los productos sin precio van al final en los órdenes por precio |
| RF-06 | Estado de filtros, orden y búsqueda en la URL | Copiar y abrir la URL reproduce la misma vista |
| RF-07 | Precio en COP con `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`; `null` → "Consultar precio" | Test unitario con valores de ejemplo |
| RF-08 | Detalle con galería, tallas, colores y CTA de WhatsApp | El enlace `wa.me` incluye nombre, marca, talla, color y URL del producto. Si `store.whatsapp` es `null`, el CTA y el botón flotante no se muestran |
| RF-09 | Favoritos en `localStorage` con contador en el header | Persisten al recargar; si `localStorage` falla, la app sigue funcionando |
| RF-10 | Compartir producto | Web Share API si existe; si no, copia el enlace y muestra confirmación |
| RF-11 | Título y descripción por ruta (`<title>`/`<meta>` en componentes, soportado por React 19). Formato: `{nombre} · {marca} — Chloe District` | El título de la pestaña cambia al abrir un producto |
| RF-12 | Estados de carga, vacío y error | Al simular un fallo del `fetch` aparece el error con "Reintentar" |
| RF-13 | Rutas limpias que funcionan al abrirse directamente | Abrir `/p/{id}` en una pestaña nueva del sitio publicado carga el producto, no un 404 del servidor |
| RF-15 | Vista previa al compartir: el HTML del inicio y de cada producto trae título, descripción e imagen 1200 × 630 con URL absoluta (§12.2) | El HTML de `/p/<id>`, sin ejecutar JS, contiene `og:title` con el nombre del producto y `og:image` absoluta |
| RF-14 | El admin no existe en producción | `/admin` en el sitio publicado muestra la 404; el control de `check-dist` pasa |

## 11. Requisitos no funcionales

- **Accesibilidad (WCAG 2.2 AA)**: contrastes de la §8.2; foco visible (contorno `red` de 2 px con separación); navegación completa por teclado; *bottom sheet* y visor con gestión de foco y `Escape`; `alt` obligatorio; `lang="es"`.
- **Rendimiento** (objetivos medidos con Lighthouse móvil sobre el sitio publicado): LCP < 2,5 s, CLS < 0,1, puntuación ≥ 90. Medios: imágenes WebP de 480 y 1200 px con `srcset` y `sizes`, `width`/`height` declarados, `loading="lazy"` salvo en la primera pantalla, fuentes con `font-display: swap` y solo los pesos usados.
- **Compatibilidad del sitio**: últimas 2 versiones de Chrome, Edge, Safari (macOS e iOS) y Firefox, y Chrome Android.
- **Compatibilidad del admin**: Chrome o Edge de escritorio para guardar directo; cualquier navegador moderno con la descarga .zip.
- **Robustez**: todo acceso a `localStorage`/IndexedDB va envuelto en `try/catch`; la app pública funciona sin almacenamiento.

## 12. Hosting y despliegue [D-02]

Destino: **Cloudflare Pages con dominio propio**, conectado al repositorio de GitHub (integración Git). Cada push a `main` compila y publica; las demás ramas generan deployments de vista previa. Cloudflare compila (CI), pero no ejecuta nada en tiempo de ejecución: el sitio sigue siendo estático (no se usan Pages Functions).

Documentación consultada el 2026-12-02: [serving-pages](https://developers.cloudflare.com/pages/configuration/serving-pages/), [headers](https://developers.cloudflare.com/pages/configuration/headers/), [build-image](https://developers.cloudflare.com/pages/configuration/build-image/), [build-configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), [custom-domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [limits](https://developers.cloudflare.com/pages/platform/limits/).

### 12.1 Configuración del proyecto en Cloudflare Pages

| Campo | Valor |
|---|---|
| Origen | Repositorio `CamiloWG/ChloeDistrictShop` (*Connect to Git*) |
| Rama de producción | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Variable `SITE_URL` (entorno *Production*) | `https://<dominio>` sin barra final. Obligatoria: el build de producción falla sin ella |
| Versión de Node | La fija `.node-version` (`22.23.4`) en el repo. El sistema de build v2 trae una versión por defecto más vieja, y Vite 8 exige ≥ 20.19 |

En el repositorio:

- **SPA**: Pages sirve `index.html` para cualquier ruta que no corresponda a un archivo, **siempre que no exista un `404.html` en la raíz** del output. `check-dist.mjs` falla si aparece uno.
- **`public/_headers`**: caché larga (`immutable`) solo para archivos con hash en el nombre (`/assets/*`, `/catalog/images/*`, `/og/*`) y dos cabeceras de seguridad básicas. El resto usa el comportamiento por defecto de Pages (`public, max-age=0, must-revalidate` + ETag): el HTML y `catalog.json` se revalidan siempre.
- Límites del plan gratuito: 20.000 archivos por sitio y 25 MiB por archivo. El build actual genera alrededor de 300 archivos.

### 12.2 Vista previa al compartir enlaces (Open Graph)

Los rastreadores de WhatsApp, Facebook, X o iMessage **no ejecutan JavaScript**: leen solo el HTML. Por eso, después de `vite build`, `scripts/prerender-meta.mjs`:

1. Reescribe en `dist/index.html` el bloque `<!-- meta:start -->…<!-- meta:end -->`: título, descripción, `canonical`, Open Graph (`og:title`, `og:description`, `og:url`, `og:image` 1200 × 630 con tipo, tamaño y `alt`, `og:locale` `es_CO`) y Twitter Cards, todos con URLs absolutas.
2. Genera `dist/p/<id>.html` por cada producto visible: el mismo HTML de la SPA con el título, la descripción (precio o "Agotado") y la imagen del producto. Pages sirve `/p/<id>` desde ese archivo y la SPA arranca normal.
3. Genera `dist/og/<foto>.jpg` (1200 × 630, JPEG): foto del producto a la izquierda y logo a la derecha. El nombre lleva el hash de la foto, así que una foto nueva produce una URL nueva y las apps no reutilizan la imagen vieja.

URL base: `SITE_URL`. En deployments de vista previa de Pages, si no está definida, se usa `CF_PAGES_URL`. En local, sin ninguna de las dos, se usan rutas relativas y se muestra un aviso.

Consecuencia: el contenido del sitio se sigue cargando en tiempo de ejecución, pero **las vistas previas solo cambian con un nuevo build**. Con la integración Git, cada push de la rutina del admin (§6.3) recompila, así que no hay pasos extra.

### 12.3 Dominio propio

1. En el dashboard: *Workers & Pages* → el proyecto → *Custom domains* → *Set up a custom domain* → escribir el dominio. **Primero aquí y después el DNS**: crear el CNAME antes produce el error 522.
2. **Dominio raíz** (`midominio.com`): la zona DNS debe estar en Cloudflare (cambiar los nameservers en el registrador). Cloudflare crea el registro.
3. **Subdominio** (`tienda.midominio.com`): no hace falta mover la zona; basta un CNAME en el DNS actual hacia `<proyecto>.pages.dev`.
4. Si van a usar el dominio con y sin `www`, agregar ambos al proyecto. `SITE_URL` debe ser el que usen como principal.
5. Registros CAA existentes pueden impedir la emisión del certificado: revisarlos si el dominio queda "pendiente".

### 12.4 Verificaciones después del primer deploy

| Qué | Cómo | Esperado |
|---|---|---|
| Ruta de producto | Pedir solo cabeceras de `https://<dominio>/p/<id>` (`curl -sI`) | `200`, sin redirección. **[Verificar]** la doc no detalla este caso exacto |
| Meta del producto | Ver el código fuente de `https://<dominio>/p/<id>` y buscar `og:title` | El título del producto |
| Fallback SPA | Abrir `https://<dominio>/favoritos` en una pestaña nueva | La página de favoritos, no un 404 |
| Caché | Cabeceras de `https://<dominio>/assets/<archivo>.js` | `Cache-Control: public, max-age=31536000, immutable` |
| Vista previa | [Sharing Debugger de Facebook](https://developers.facebook.com/tools/debug/) y enviar el enlace en un chat de WhatsApp | Imagen, título y descripción del producto |

Las apps guardan en caché las vistas previas. Un enlace compartido antes del cambio puede seguir mostrando la versión anterior un tiempo. El Sharing Debugger permite forzar la relectura en Facebook.

## 13. Estructura del proyecto

```
docs/
  SPEC.md
  GUIA-ADMIN.md                # F4: rutina del dueño paso a paso
  design-preview.html
  preview-assets/              # miniaturas usadas solo por la vista previa
  brand/                       # SVG maestros del logo
public/
  _headers                     # cabeceras de Cloudflare Pages (§12.1)
  catalog/
    catalog.json               # fuente de verdad del contenido
    images/                    # *.webp (1200 px) y *-sm.webp (480 px)
  favicon.svg  apple-touch-icon.png  icon-512.png  og-image.jpg
scripts/
  import-photos.mjs            # importación inicial con sharp (solo local)
  build-brand-assets.mjs       # logo en trazos e íconos (solo local)
  prerender-meta.mjs           # meta para compartir + páginas de producto (§12.2)
  check-dist.mjs               # falla el build si el admin se cuela o falta algo del deploy
src/
  main.tsx
  app/                         # router (admin solo en DEV), layout, proveedores
  catalog/                     # schema.ts (Zod), loader, filtros, formato de precio
  components/                  # Logo, ProductCard, CategoryChips, FilterSheet, Gallery…
  pages/                       # Home, ProductDetail, Favorites, NotFound
  admin/                       # solo desarrollo: editor, imágenes, borrador, guardar, ajustes
  styles/                      # tokens.css, reset.css, typography.css
  test/
```

Scripts de `package.json`: `dev`, `admin` (`vite --open /admin`), `build` (`tsc -b && vite build && node scripts/prerender-meta.mjs && node scripts/check-dist.mjs`), `preview`, `lint`, `test`, `import:photos`, `brand:assets`.

## 14. Importación inicial

`scripts/import-photos.mjs` (Node + sharp, solo local):

1. Lee `Chloe District/` y asigna la categoría según la tabla de la §4.
2. Excluye las 9 imágenes de [D-07] (lista configurable en el script).
3. Genera las versiones WebP de 1200 y 480 px con el nombre por hash de la §7, respetando EXIF.
4. Crea productos con nombre provisional descriptivo, `brand: null`, `price: null`, `sizes: []`, `status: 'available'`, `alt` en borrador y `createdAt` igual a la fecha de importación.
5. Escribe `public/catalog/catalog.json` validado con el esquema.

Después, nombres, marcas, precios, tallas, colores y descripciones se completan desde `/admin`. El script se puede reejecutar sin pisar productos ya editados: solo agrega fotos nuevas.

## 15. Decisiones y pendientes

### 15.1 Decisiones (2026-12-02)

| ID | Decisión | Origen |
|---|---|---|
| D-01 | Panel `/admin` local, excluido del build del sitio público. El repositorio es la fuente de verdad. **Modificada por D-09**: además del panel local habrá un panel web protegido | Respuesta del responsable; ampliada el 2026-12-03 |
| D-02 | Hosting: **Cloudflare Pages con dominio propio** e integración Git (cada push a `main` publica). Rutas limpias por el fallback de SPA de Pages; meta para compartir generadas en el build (§12) | Respuesta del responsable (2026-12-02; reemplaza la opción Hostinger) |
| D-03 | Logo: la propuesta tipográfica de la §8.4 es el logo definitivo | Delegado por el responsable |
| D-04 | Moneda: pesos colombianos (COP) | Respuesta del responsable |
| D-05 | Se muestran las marcas: campo `brand`, filtro, búsqueda y títulos. Riesgo R-01 aceptado por el negocio | Respuesta del responsable |
| D-06 | Categorías de la §4 confirmadas, incluida "Polos" | Respuesta del responsable |
| D-07 | Se excluyen de la importación las 8 fotos de proveedor y la pieza del globo | Propuesta sin objeción |
| D-08 | Sin precios: `null` → "Consultar precio" hasta que se carguen desde el admin | Propuesta sin objeción |
| D-09 | **Panel web** en `admin.chloedistrict.com` (opción B): Cloudflare Access delante del subdominio y una función en Cloudflare que publica con una GitHub App. La clave vive en Cloudflare, nunca en el navegador. El panel local (`npm run admin`) se mantiene como respaldo. **Excepción acordada a la regla "solo frontend"**: aplica solo al panel; el sitio público sigue 100 % estático | Respuesta del responsable (2026-12-03) |
| D-10 | El panel web corre en **Cloudflare Workers** (Worker `chloe-admin`, assets estáticos + código en `/api/*`), no en Pages. Con Workers se pueden apagar `*.workers.dev` y las Version URLs desde la configuración, y la validación de la credencial de Access está documentada | Validación del 2026-12-03 (§21.2) |

### 15.2 Pendientes (ninguno bloquea empezar)

| ID | Pendiente | Bloquea | Cómo se resuelve |
|---|---|---|---|
| P-01 | Número de WhatsApp de pedidos e Instagram | El lanzamiento (WhatsApp es el canal de pedido) | Se cargan en *Ajustes de tienda* del admin |
| P-02 | Dominio exacto (raíz o subdominio) y si su DNS ya está en Cloudflare | El deploy de producción (`SITE_URL`) | Configurar según §12.1 y §12.3 |
| P-03 | Precios, marcas, tallas y colores reales por producto | El lanzamiento | Se cargan en el admin después de la importación |
| P-04 | Textos de marca: frase del hero, barra de anuncios, ciudad, horario, envíos | Nada | Textos provisionales; los de la barra se editan en el admin |
| P-05 | ¿El repositorio es privado? | La configuración del dueño (§6.5) | Si es privado, invitar al dueño como colaborador |

## 16. Riesgos y consideraciones

| ID | Riesgo | Mitigación |
|---|---|---|
| R-01 | **Marcas de terceros.** Las fotos muestran logos y estampados de marcas registradas y la etiqueta "Top Quality". No puedo verificar su procedencia. Mostrar esos nombres en títulos, filtros y metadatos puede generar reclamaciones de marca y retiros del hosting | **Aceptado por el negocio** [D-05]. En la interfaz, las marcas aparecen solo como texto: sin sus logotipos en el diseño del sitio y sin afirmar afiliación con ellas |
| R-02 | Sin backend, publicar requiere guardar, hacer commit y push | Despliegue automático de Cloudflare Pages en cada push (§12); guía del dueño (§6.5) |
| R-03 | Dos personas editando a la vez pueden pisarse; un conflicto de git en `catalog.json` es difícil de resolver para el dueño | `git pull` antes de editar; aviso del admin si el archivo cambió en disco; acordar un solo editor a la vez |
| R-04 | El borrador vive en el navegador: se pierde si se borran los datos del sitio | Aviso de cambios sin guardar y descarga .zip como respaldo |
| R-05 | Las fotos actuales tienen encuadres y proporciones distintas | Recorte 4:5 en tarjeta y foto completa en detalle; recomendar una guía de fotos (fondo y encuadre fijos) |
| R-06 | Las apps guardan en caché las vistas previas; un enlace ya compartido puede tardar en reflejar cambios | Imágenes con hash en el nombre; Sharing Debugger de Facebook para forzar la relectura (§12.4) |
| R-07 | Las versiones mayores recientes (Vite 8, React Router 8, TypeScript 7, Vitest 5, opentype.js 2) pueden traer cambios que no he revisado | Leer las notas de versión en F0; fijar versiones con `package-lock.json` |
| R-08 | El dueño necesita Node, GitHub Desktop y acceso al repo | Configuración única asistida (§6.5) y `docs/GUIA-ADMIN.md` |
| R-09 | Cambios subidos a mano al hosting sin pasar por el repo se pierden en el siguiente despliegue | Regla de la §6.1: todo cambio pasa por el repo |
| R-10 | La respuesta exacta de Pages a `/p/<id>` (servir `p/<id>.html` sin redirección) no está detallada en la doc | Verificación de la §12.4 tras el primer deploy; si redirige, generar `p/<id>/index.html` en su lugar |

## 17. Plan de implementación

Sin estimaciones de tiempo: se acuerdan al arrancar.

| Fase | Entregable | Criterio de aceptación |
|---|---|---|
| F0 · Base | Scaffolding, tokens CSS, fuentes, router (admin solo en DEV), `Logo.tsx` y recursos de marca, `_headers`, `check-dist.mjs`, workflow de CI (lint, test, build) | `npm run build` sin errores; `dist/_headers` existe; header y footer con el logo en 360 y 1440 px; favicon visible |
| F1 · Datos | Esquema Zod, `import-photos.mjs`, `catalog.json` inicial, loader con estados | El catálogo importado pasa la validación; tests del esquema en verde |
| F2 · Catálogo | Inicio, hero, mosaico de categorías, grilla, chips, búsqueda, filtros (incluida la marca), orden, estado en la URL | RF-01 a RF-07 cumplidos con tests |
| F3 · Detalle | Galería, tallas, colores, WhatsApp, compartir, favoritos, relacionados, 404 | RF-08 a RF-12; navegación completa por teclado |
| F4 · Admin | CRUD, marcas con sugerencias, imágenes en el navegador, borrador en IndexedDB, guardar en disco y .zip, importar, ajustes de tienda, `GUIA-ADMIN.md` | Crear, editar y borrar un producto con foto, guardar, hacer push y verlo publicado; RF-14 (el build falla si el admin se cuela) |
| F5 · Pulido y deploy | Animaciones, accesibilidad, rendimiento, meta para compartir (§12.2), despliegue en Cloudflare Pages con dominio propio (§12) | RF-13 en el sitio real; Lighthouse móvil ≥ 90; sin errores de consola; revisión en iPhone y Android reales |

## 18. Definición de terminado (v1)

- Todos los RF de la §10 con su criterio de aceptación comprobado.
- `npm run build` (con `check-dist`), `npm run lint` y `npm test` en verde en CI.
- Sitio publicado en el dominio acordado, con WhatsApp configurado y el catálogo editado de punta a punta con el admin, por el desarrollador y por el dueño.
- Este SPEC actualizado con las decisiones tomadas durante el desarrollo.

## 19. Arranque (F0)

1. Generar la plantilla **en una carpeta temporal**, no en la raíz: `--overwrite` puede vaciar la carpeta y borrar `docs/`.

   ```bash
   npm create vite@9.4.0 ../cd-scaffold -- --template react-ts --no-interactive
   ```

   Los flags `--template` y `--no-interactive` aparecen en el código del CLI de `create-vite` 9.4.0. Todavía no he ejecutado el comando.
2. Copiar el contenido de `../cd-scaffold/` a la raíz del repo y fusionar a mano `README.md` y `.gitignore` (mantener `Chloe District/`; agregar `node_modules`, `dist` y `.env*`).
3. Instalar dependencias:

   ```bash
   npm install
   npm install react-router zod idb-keyval fflate @fontsource/playfair-display @fontsource-variable/inter
   npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom sharp opentype.js
   ```

4. Revisar las notas de versión de React Router 8, Vite 8, TypeScript 7, Vitest 5 y opentype.js 2 (R-07).
5. Crear una rama de trabajo (`feat/f0-base`) y seguir los entregables de F0 de la §17.

## 20. Estado de la implementación (2026-12-02)

Rama `feat/catalogo-v1`, sin commits todavía.

### 20.1 Hecho y verificado

| Fase | Estado | Cómo se verificó |
|---|---|---|
| F0 · Base | Hecha | `npm run build` OK; `dist/_headers` presente; logo, favicon, íconos y `og-image.jpg` generados por `npm run brand:assets`; workflow de CI en `.github/workflows/ci.yml` (aún no ejecutado en GitHub) |
| F1 · Datos | Hecha | `npm run import:photos`: 56 productos, 9 fotos excluidas (D-07), 12,4 MB de WebP (1200 px ≈ 191 KB, 480 px ≈ 36 KB de media); test que valida el `catalog.json` del proyecto |
| F2 · Catálogo | Hecha | Playwright sobre el build: búsqueda sin tildes, chips y filtros reflejados en la URL, sin desborde horizontal en 320, 360, 390, 768, 1024 y 1440 px (inicio, detalle, favoritos y 404), sin errores de consola |
| F3 · Detalle | Hecha | Visor abre y cierra con Escape; favoritos con contador; título por producto; 404 para productos inexistentes |
| F4 · Admin | Hecha | Playwright en `npm run dev`: edición rápida de precio y marca (con unificación de escritura), validación de oferta, foto procesada en el navegador, borrador restaurado tras recargar, "Ver como cliente", descarga y contenido del .zip, escritura en disco (`writeToProject`) con borrado de huérfanas probada sobre OPFS. En producción `/admin` muestra la 404 y `check-dist` falla si se inyecta la marca del admin en `dist/` (probado) |
| F5 · Pulido y deploy | Parcial | Animaciones, accesibilidad base y meta para compartir hechas: el build genera la meta del inicio, 56 páginas de producto y 56 imágenes JPEG de 1200 × 630, y falla en producción sin `SITE_URL` (probado simulando las variables de Cloudflare). Falta el deploy real (P-02), Lighthouse y dispositivos reales |

Pruebas: 34 (Vitest) en `src/**/*.test.ts(x)`.

### 20.2 Desviaciones y hallazgos

- **opentype.js 2.0** falla al aplicar sustituciones `ccmp` de Playfair (`stringToGlyphs`) y su `Path.toPathData` emite `NaN` en algunos puntos. `build-brand-assets.mjs` mapea carácter → glifo y serializa los trazados por su cuenta.
- **Datos importados**: nombres y colores son descriptivos y provisionales; marca, precio y tallas quedan vacíos (D-08, P-03). No se infirieron marcas de los logos.
- **Bundle público**: ≈ 139 KB gzip de JS, sobre todo react-dom, react-router y zod. Sin medir con Lighthouse; si no alcanza ≥ 90 en móvil, la primera opción es validar con `zod/mini`.
- **Aviso en desarrollo**: React Router muestra "No `HydrateFallback` element provided" al abrir `/admin` aunque la ruta define `HydrateFallback`. Solo en el panel local; no afecta el funcionamiento. Pendiente de investigar.

### 20.3 Pendiente de verificación manual

- "Guardar en el proyecto" con el selector de carpetas real de Chrome/Edge (la API se probó sobre OPFS, no con el diálogo nativo).
- Revisión en iPhone y Android reales.
- Deploy en Cloudflare Pages y las verificaciones de la §12.4 (incluido RF-13).

## 21. Panel web (D-09, D-10)

### 21.1 Arquitectura

```mermaid
flowchart LR
  U[Editor autorizado] -->|correo + PIN + MFA| A[Cloudflare Access]
  A -->|Cf-Access-Jwt-Assertion| W[Worker chloe-admin · admin.chloedistrict.com]
  W -->|assets| P[Panel /admin compilado]
  W -->|/api/* valida firma JWT| G[GitHub App · Contents R/W solo en este repo]
  G -->|commit en main| R[Repositorio]
  R -->|build automático| S[Cloudflare Pages · chloedistrict.com]
```

- **Acceso**: aplicación *self-hosted* de Access para `admin.chloedistrict.com` (bloqueo por defecto). Política *Allow* con dos correos, ingreso con One-time PIN, MFA propio de Access y sesión de 24 h.
- **Worker** `chloe-admin`:
  - sirve el panel compilado como assets estáticos;
  - `/api/*` pasa primero por su código (`assets.run_worker_first`);
  - `workers_dev: false` y `preview_urls: false`, para que la única entrada sea el dominio protegido.
- **Credencial de Access**: el Worker **verifica la firma** de `Cf-Access-Jwt-Assertion` con las claves públicas del equipo (`https://solitary-dream-e383.cloudflareaccess.com/cdn-cgi/access/certs`). Comprueba `iss`, `aud` (AUD Tag de la aplicación), `exp` y `nbf`. Con assets estáticos Cloudflare no entrega `ctx.access` al Worker: está documentado y se confirmó en la prueba.
- **Defensa en profundidad**:
  - el Worker repite la lista de correos permitidos (variable `ALLOWED_EMAILS`), por si la política de Access se configura mal;
  - las escrituras exigen `Content-Type: application/json` y un `Origin` igual a `https://admin.chloedistrict.com`, contra CSRF.
- **Publicación**:
  1. Validación con el mismo esquema Zod del sitio.
  2. Un único commit con la API de Git: blobs → tree con `base_tree` → commit → actualizar `main` **sin forzar**. Si alguien publicó entretanto, GitHub rechaza la actualización y el panel avisa en vez de pisar cambios.
  3. Ese commit dispara el build de Cloudflare Pages del sitio público.
- **GitHub App**:
  - solo instalada en `CamiloWG/ChloeDistrictShop`, con *Contents: Read & write* y sin webhook;
  - JWT RS256 con `exp` ≤ 10 min, `iat` 60 s en el pasado e `iss` = Client ID (recomendado por GitHub);
  - tokens de instalación de 1 h, pedidos por publicación y sin asumir su largo (GitHub está desplegando un formato nuevo).
- **Configuración**:
  - no secretos en `admin/wrangler.jsonc` (`vars`): equipo de Access, AUD Tag, dueño/repositorio/rama, Client ID de la app y correos permitidos;
  - **secreto** solo en el dashboard: `GH_APP_PRIVATE_KEY`. Nunca en el repo ni en el chat.

### 21.2 Validación (2026-12-03)

| Prueba | Resultado | Fuente |
|---|---|---|
| Sin sesión, `admin.chloedistrict.com/` y `/api/whoami` | `302` al ingreso de Access (`solitary-dream-e383.cloudflareaccess.com`) | Verificado desde fuera |
| Con sesión, `/api/whoami` en un Worker con assets | `200`; `cabeceraAccessPresente: true`; `aud` = AUD Tag de la app; `iss` = equipo; `ctxAccessDisponible: false` | Resultado reportado por el responsable |
| PIN por correo y MFA | Configurados | Reportado por el responsable (no verificado desde fuera) |
| Variante con Pages Functions en el mismo proyecto | No aplica: el proyecto es un Worker y `functions/` no se usa (404) | Diagnóstico del 2026-12-03 |

Identificadores (no son secretos):
- Equipo de Access: `solitary-dream-e383.cloudflareaccess.com`.
- AUD Tag: `8646a4248b063cdcfd35e77a4876964ef5f44b11b0672f6f60431c0135032b5e`.

### 21.3 Plan de desarrollo

| Fase | Entregable | Criterio de aceptación |
|---|---|---|
| W1 · Build | `npm run build:admin` compila el panel como SPA independiente para el Worker; el sitio público sigue sin código del admin (`check-dist`) | Build de ambos en CI; `check-dist` en verde |
| W2 · API | Verificación de la credencial de Access, lista de correos, protección CSRF, `GET /api/catalog` (catálogo y SHA actuales de `main`) y `POST /api/publish` (validación + commit atómico sin forzar) | Tests unitarios: firma válida, inválida, vencida y con `aud` ajeno; `Origin` ajeno rechazado; conflicto → `409` |
| W3 · Panel | Modo web: carga desde `/api/catalog`; "Publicar" llama a `/api/publish`; aviso de conflicto con opción de recargar. El modo local (disco y .zip) no cambia | Crear, editar y borrar un producto con foto desde el panel web y verlo publicado en `chloedistrict.com` |
| W4 · Endurecimiento | CSP estricta, `X-Robots-Tag: noindex`, `frame-ancestors 'none'` y límites de tamaño de la petición | Cabeceras verificadas desde fuera |
| W5 · Paso a producción | Rama de producción del Worker = `main`; eliminar la prueba `whoami`; guía del dueño actualizada | Checklist de la §21.2 repetido en producción |

### 21.4 Riesgos propios del panel web

| ID | Riesgo | Mitigación |
|---|---|---|
| R-11 | Robo de la sesión de Access o del correo de un editor | MFA de Access, verificación en dos pasos del correo y sesión de 24 h |
| R-12 | Política de Access mal configurada | Lista de correos repetida en el Worker; firma, `aud` e `iss` verificados en cada petición |
| R-13 | Fuga de la clave de la GitHub App | Clave solo como secreto de Cloudflare; app limitada a un repo y a *Contents*; rotación generando una clave nueva y borrando la vieja |
| R-14 | Publicación simultánea de dos editores | Actualización de `main` sin forzar → `409` y recarga |
| R-15 | Un commit con datos inválidos rompe el sitio | Validación Zod en el panel y en el Worker; el build del sitio público valida de nuevo y falla antes de publicar |

### 21.5 Estado (2026-12-03)

Rama `feat/panel-web`.

| Fase | Estado | Verificación |
|---|---|---|
| W1 · Build | Hecha | `npm run build:admin` (Vite en modo `admin`) genera `admin/dist` (~1 MB, sin fotos: se leen del sitio público). El build público sigue sin código del admin (`check-dist`) |
| W2 · API | Hecha | `admin/src/`: `access.js` verifica la firma, `aud`, `iss`, `exp`/`nbf` y la lista de correos; `github.js` maneja el JWT de la app, el token de instalación y un commit atómico sin forzar (reintenta una vez si la rama avanzó por otros archivos, `409` si cambió `catalog.json`); `worker.js` hace el ruteo, la protección CSRF (`Origin` + JSON), los límites de tamaño, la validación Zod y las cabeceras. 12 pruebas en `admin/src/worker.test.js` con claves reales generadas en la prueba |
| W3 · Panel | Hecha | Modo web: carga desde `/api/catalog`, "Publicar" llama a `/api/publish`, aviso de conflicto, correo de la sesión y "Salir", y respaldo .zip. El modo local no cambia. E2E local con el Worker real, Access y GitHub simulados: publicar precio, producto nuevo con fotos, conflicto entre dos pestañas sin escribir nada, y "Ver como cliente" |
| W4 · Endurecimiento | Hecha en código | `admin/public/_headers` (CSP, `noindex`, `frame-ancestors 'none'`, Permissions-Policy) y cabeceras propias en `/api/*`. El sitio público permite CORS de solo lectura en `/catalog/*` únicamente para `https://admin.chloedistrict.com`. Pendiente verificarlas en el deploy real |
| W5 · Producción | En curso | Prueba real en `pruebas-panel` correcta (2026-12-03): el panel publicó en el repo y Cloudflare Pages generó la vista previa (resultado reportado por el responsable). `GH_BRANCH` pasa a `main` |

**Configuración del Worker `chloe-admin`** (Workers Builds):

| Campo | Valor |
|---|---|
| Root directory | vacío (raíz del repo) |
| Build command | `npm ci && npm run build:admin` |
| Deploy command | `npx wrangler deploy --config admin/wrangler.jsonc` |
| Rama de producción | `main` |
| Secretos | `GH_APP_PRIVATE_KEY` (contenido del `.pem`) y `ALLOWED_EMAILS` (correos separados por coma) |
| `GH_BRANCH` (en `admin/wrangler.jsonc`) | `main`. Para probar cambios del panel sin tocar el sitio, apuntar temporalmente a una rama de pruebas |

**Decisión de privacidad**: el correo del editor no se escribe en el mensaje de commit, porque el historial puede ser público. Quién publicó queda en los registros de Cloudflare Access.

**Checklist de W5**:
1. Las pruebas en `pruebas-panel` pasan en el entorno real.
2. Fusionar `feat/panel-web` en `main`.
3. Cambiar `GH_BRANCH` a `main` y la rama de producción del Worker a `main`.
4. Repetir las pruebas de la §21.2.
5. Borrar la rama `pruebas-panel`.

