# Chloe District — Catálogo web · SPEC

| | |
|---|---|
| **Estado** | Borrador v0.1 — pendiente de revisión y de las preguntas de la §15 |
| **Fecha** | 2026-12-02 |
| **Responsable** | Camilo Madero |
| **Repositorio** | `github.com/CamiloWG/ChloeDistrictShop` |
| **Vista previa del diseño** | [`docs/design-preview.html`](./design-preview.html) (abrir en el navegador) |

Convención del documento: lo marcado **[Supuesto]** no está confirmado y debe validarse; lo marcado **[Pendiente P-xx]** depende de una pregunta abierta de la §15.

---

## 1. Objetivo

Construir una página web tipo catálogo para **Chloe District** donde cualquier visitante vea los productos (ropa) con fotos, precio, tallas y colores, y pueda pedir un producto por WhatsApp. Debe ser llamativa, agradable, responsive, llevar el logo *Chloe District* y funcionar **exclusivamente en el frontend**.

El dueño del catálogo debe poder **agregar, editar y eliminar productos** sin tocar código, respetando la restricción de "solo frontend" (ver §6).

## 2. Alcance

**Incluye (v1)**

- Catálogo público: inicio, listado por categorías, búsqueda, filtros, orden y detalle de producto.
- Pedido por WhatsApp con mensaje prellenado (enlace `wa.me`; no es una integración, es un enlace).
- Favoritos guardados en el dispositivo del visitante.
- Panel `/admin` para gestionar productos y categorías, con publicación por archivos.
- Script local de importación inicial de las fotos de `Chloe District/`.
- Diseño responsive, accesible (WCAG 2.2 AA) y con la identidad visual de la §8.

**No incluye (v1)**

- Carrito, checkout, pagos, inventario por unidades, cuentas de usuario.
- Backend, base de datos, CMS, Firebase, Google Sheets o cualquier API propia o de terceros en tiempo de ejecución.
- Modo oscuro conmutable (la marca ya usa secciones oscuras; se puede evaluar en v2).
- Previsualización por producto al compartir enlaces (Open Graph por producto). Ver riesgo R-06.

## 3. Restricción "solo frontend": qué significa aquí

1. El sitio es un **build estático** (HTML + JS + CSS + JSON + imágenes) servido por cualquier hosting estático. Servir archivos no es un backend.
2. No hay servidor propio, ni base de datos, ni servicios externos que el sitio consulte en tiempo de ejecución. Las fuentes tipográficas se empaquetan con el sitio (no se cargan desde Google Fonts).
3. Las herramientas que corren **solo en la máquina del desarrollador** (Vite, el script de importación con `sharp`, tests) no forman parte del sitio publicado.
4. **Consecuencia inevitable:** sin backend, un cambio hecho en un navegador no puede llegar por sí solo a los demás visitantes. Siempre existirá un paso de **publicar** (subir los archivos actualizados al hosting). La §6 diseña ese paso para que sea lo más simple posible.

## 4. Inventario observado en `Chloe District/`

Revisé las 65 fotos. Todas son JPEG de 1080–1600 px de lado mayor (22 MB en total). La carpeta está en `.gitignore`, así que **no está versionada**: las imágenes optimizadas que use la web sí se versionarán en `public/catalog/images/`.

| Carpeta / archivo | Fotos | Contenido observado | Categoría propuesta |
|---|---|---|---|
| `𝐂𝐇𝐀𝐋𝐄𝐂𝐎 1/2/3.jpeg` (raíz) | 3 | Chalecos acolchados negro y oliva | Chalecos |
| `𝑪𝑯𝑨𝑸𝑼𝑬𝑻𝑨 𝑻𝑶𝑷 𝑸𝑼𝑨𝑳𝑰𝑻𝒀 1/2.jpeg` (raíz) | 2 | Chaquetas acolchadas (puffer) negras | Chaquetas |
| `𝐆𝐋𝐎𝐁𝐎 𝐒𝐔𝐏𝐑𝐄𝐌𝐄.jpeg` (raíz) | 1 | Pieza promocional vertical con texto, no foto de producto | Accesorios |
| `ᴄʜᴀǫᴜᴇᴛᴀ ʀᴏᴍᴘᴇ ᴠɪᴇɴᴛᴏꜱ/` | 7 | Rompevientos con capota (rojo, negro, estampados, cuadros) | Rompevientos |
| `𝐂𝐡𝐚𝐪𝐮𝐞𝐭𝐚 𝐭𝐨𝐩 𝐪𝐮𝐚𝐥𝐢𝐭𝐲/` | 9 | Hoodies con cremallera (estampados, pedrería, lisos) | Hoodies |
| `𝐵𝑢𝑠𝑜 𝑐𝑢𝑒𝑙𝑙𝑜 𝑟𝑒𝑑𝑜𝑛𝑑𝑜 - 𝑐𝑎𝑝𝑜𝑡𝑎 𝑦 𝑐ℎ𝑎𝑞𝑢𝑒𝑡𝑎/` | 11 | Busos cuello redondo, cuello polo y chaquetas deportivas | Busos |
| `WhatsApp Unknown 2026-12-02 at 2.20.07 PM/` | 4 | Camisas polo estampadas y de cuadros | Polos **[Supuesto: la carpeta no tiene nombre]** |
| `ᴄᴏɴᴊᴜɴᴛᴏ ᴘᴀɴᴛᴀʟᴏɴ - ᴄᴀᴍɪꜱᴀ ᴘᴏʟᴏ/` | 7 | Conjuntos polo + pantalón | Conjuntos polo |
| `𝐂𝐎𝐍𝐉𝐔𝐍𝐓𝐎𝐒/` | 21 | 13 conjuntos camiseta + short fotografiados en rack; 8 imágenes de proveedor (ver abajo) | Conjuntos |

**Observaciones que afectan el producto**

- **Estilo fotográfico consistente**: rack metálico negro, pared de listones beige/gris, piso claro y luz cálida. La paleta de la §8 sale de aquí.
- **8 fotos de proveedor no aptas** para el catálogo en `𝐂𝐎𝐍𝐉𝐔𝐍𝐓𝐎𝐒/`: collages con texto en chino, logos tachados con una "X" o modelos de terceros. Archivos: `12.32.35 PM (2)`, `(3)`, `(4)`; `12.32.36 PM`, `(1)`, `(2)`, `(3)`, `(4)`. Propuesta: excluirlas de la importación y reemplazarlas por fotos propias **[Pendiente P-07]**.
- `𝐆𝐋𝐎𝐁𝐎 𝐒𝐔𝐏𝐑𝐄𝐌𝐄.jpeg` es una historia de 9:16 con texto superpuesto; se verá mal recortada en tarjeta. Conviene una foto limpia del producto.
- Muchas fotos muestran **el mismo modelo en 2–4 colores**. Regla de importación: **1 foto = 1 producto con sus colores**; si dos fotos son el mismo producto se fusionan desde el admin.
- Las proporciones varían entre 0,56 y 2,06 (ancho/alto). La tarjeta usa recorte 4:5; el detalle muestra la foto completa (§8.6).
- No hay **precios** en el material recibido. No se inventarán: los productos importados quedan como "Consultar precio" hasta que se carguen **[Pendiente P-05]**.
- Las prendas muestran **marcas de terceros** y el rótulo "Top Quality". Ver riesgo R-01.

## 5. Stack técnico

Versiones consultadas en el registro de npm el 2026-12-02 (`npm view <paquete> version`). Se fijan al hacer el scaffolding y se revisan en cada actualización.

| Pieza | Elección | Versión verificada | Motivo |
|---|---|---|---|
| UI | React + React DOM | 19.3.1 (`latest`) | Requisito: última estable |
| Build / dev server | Vite (plantilla `react-ts` de `create-vite` 9.4.0) | ^8.4 | Estándar actual para SPA React; build estático |
| Lenguaje | TypeScript | ~7.0.2 (la que fija la plantilla) | Tipos para el modelo de datos |
| Lint | oxlint (incluido en la plantilla) | ^1.94 | Viene con la plantilla |
| Enrutado | React Router | 8.5.x | Rutas de detalle compartibles. **Revisar la API de v8 en la doc oficial antes de implementar; no la he verificado.** |
| Validación de datos | Zod | 4.6.x | Valida `catalog.json` al cargar y antes de publicar |
| Borrador del admin | idb-keyval (IndexedDB) | 6.3.0 | Persistir borrador e imágenes en el navegador |
| Exportación .zip | fflate | 0.8.3 | Empaquetar JSON + imágenes en el navegador |
| Tipografías | `@fontsource/playfair-display` (400/700/900 + itálicas), `@fontsource-variable/inter` | 5.3.0 | Fuentes autoalojadas, sin servicio externo |
| Estilos | CSS Modules + variables CSS (tokens) | — | Control total del look editorial sin dependencias extra |
| Estado | Estado de React + contexto; filtros en la URL | — | No justifica una librería de estado |
| Tests | Vitest + Testing Library | 5.1.x / 16.3.x | Lógica de filtros, esquema y componentes |
| E2E (opcional, fase 5) | Playwright | 1.65.x | Flujos críticos en móvil y escritorio |
| Importación inicial | sharp (devDependency, solo local) | 0.35.6 | Convertir las fotos a WebP; no se publica |

Node local verificado: v26.13.1. Vite declara `node: ^20.19.0 || >=22.12.0`.

## 6. Gestión dinámica de productos

### 6.1 Opciones evaluadas

| Opción | ¿Solo frontend? | Para quién sirve | Veredicto |
|---|---|---|---|
| A. Editar `catalog.json` a mano | Sí | Solo desarrolladores | Base, pero no es "dinámico" para el dueño |
| B. Panel `/admin` que **exporta** el catálogo (.zip / .json) | Sí | Cualquiera, desde cualquier navegador | **Elegida** (fallback universal) |
| C. Panel `/admin` que **escribe directo** en la carpeta del proyecto (File System Access API) | Sí | Quien tenga el repo en Chrome/Edge de escritorio | **Elegida** (camino rápido) |
| D. Google Sheets, headless CMS, Firebase, Supabase | No (servicio externo) | — | Descartada por requisito |
| E. Commit con la API de GitHub desde el navegador | No (servicio + token en el navegador) | — | Descartada: requisito y seguridad (el token quedaría expuesto en el cliente) |

Soporte de `showDirectoryPicker` (File System Access): Chrome y Edge de escritorio desde la v86; Firefox y Safari no lo soportan y sus fabricantes tienen postura negativa. Fuentes: [caniuse](https://caniuse.com/mdn-api_window_showdirectorypicker), [web-features](https://web-platform-dx.github.io/web-features-explorer/features/file-system-access). Por eso B es obligatoria como alternativa.

### 6.2 Arquitectura de contenido

- **Fuente única de verdad:** `public/catalog/catalog.json` + `public/catalog/images/*.webp`, versionados en git.
- El sitio **carga el JSON en tiempo de ejecución** (`fetch` relativo a `import.meta.env.BASE_URL`, con `cache: 'no-cache'`). Así, cambiar productos **no exige recompilar el código**: basta con reemplazar esos archivos en el hosting.
- El JSON se valida con Zod al cargarlo. Si falla, el sitio muestra un error amable con "Reintentar" y registra el detalle en consola.

```mermaid
flowchart LR
  J[public/catalog/catalog.json + images/] -->|fetch| S[Sitio público]
  J -->|carga base| A[/admin]
  A <-->|borrador e imágenes| I[(IndexedDB del navegador)]
  A -->|Chrome/Edge: escribe en la carpeta| R[Repo local]
  A -->|Otros: descarga .zip| R
  R -->|git push| G[GitHub]
  G -->|build + deploy estático| H[Hosting]
  H --> J
```

### 6.3 Flujo del panel `/admin`

1. **Abrir** `/admin` (en local con `npm run dev` o en el sitio publicado **[Pendiente P-01]**). No está enlazado desde el sitio y lleva `noindex`.
2. **Cargar**: arranca con el catálogo publicado. Si hay un borrador en IndexedDB, ofrece restaurarlo. Banner fijo: "Borrador · N cambios sin publicar".
3. **Gestionar**:
   - Productos: crear, editar, duplicar, ocultar, marcar agotado, eliminar (con confirmación), reordenar dentro de la categoría.
   - Categorías: crear, renombrar, reordenar, eliminar (solo si está vacía).
   - Búsqueda y filtro por categoría/estado dentro del admin.
4. **Imágenes**: arrastrar o seleccionar fotos (máx. 15 MB c/u). El navegador las procesa:
   - Respeta la orientación EXIF (`createImageBitmap(file, { imageOrientation: 'from-image' })`).
   - Genera `1200 px` (lado mayor) y `480 px` en WebP calidad ≈ 0,82 con `canvas.toBlob`. Si el navegador no codifica WebP (el `blob.type` devuelto no es `image/webp`), usa JPEG 0,85.
   - Guarda los blobs en IndexedDB; el texto alternativo es obligatorio.
   - Reordenar (la primera es la portada) y eliminar imágenes.
5. **Vista previa**: botón "Ver como cliente" que renderiza el catálogo público con el borrador aplicado.
6. **Publicar** (valida todo con Zod; si hay errores, lista cuáles y no publica). Muestra un resumen: creados / editados / eliminados / imágenes nuevas / imágenes huérfanas.
   - **"Guardar en el proyecto"** (Chrome/Edge escritorio): se elige una vez la carpeta `public/catalog/` del repo; se escriben `catalog.json` e imágenes nuevas y se ofrece borrar las huérfanas. Antes de escribir compara el `updatedAt` del archivo en disco con el del catálogo base del borrador; si difieren, avisa que alguien publicó entretanto.
   - **"Descargar paquete (.zip)"** (cualquier navegador): `catalog/catalog.json` + `catalog/images/*` listo para reemplazar la carpeta `public/catalog/` (o subirse por la web de GitHub).
   - **"Descargar solo JSON"**: para cambios sin imágenes nuevas (precios, nombres, estados).
7. **Desplegar**: `git add public/catalog && git commit && git push` → el pipeline publica el build (§12).
8. **Importar / Respaldo**: cargar un `.zip` o `.json` exportado previamente; "Descartar borrador".

### 6.4 Seguridad del admin

No existe autenticación real en un sitio solo-frontend: cualquier contraseña quedaría en el JavaScript público. **No hace falta**, porque el admin no puede modificar el sitio publicado: solo genera archivos en el navegador de quien lo usa. Si un visitante abre `/admin`, solo juega con su copia local. Medidas: ruta no enlazada, `noindex`, código del admin en un *chunk* aparte (los visitantes no lo descargan) y una variable de build `VITE_ENABLE_ADMIN` para excluirlo del build de producción si se decide así **[Pendiente P-01]**.

## 7. Modelo de datos

```ts
type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL' | 'Única';

interface Catalog {
  schemaVersion: 1;
  updatedAt: string;               // ISO 8601; lo fija el admin al publicar
  store: {
    name: 'Chloe District';
    currency: 'COP';               // [Supuesto] Pendiente P-04
    whatsapp: string | null;       // formato internacional sin "+", p. ej. "57XXXXXXXXXX"
    instagram: string | null;      // usuario sin "@"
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
  categoryId: string;              // debe existir en categories
  price: number | null;            // COP entero > 0; null = "Consultar precio"
  compareAtPrice: number | null;   // precio anterior; debe ser > price
  description: string;             // 0–600 caracteres, texto plano
  images: ProductImage[];          // 1–8; la primera es la portada
  sizes: Size[];                   // vacío = no aplica (p. ej. accesorios)
  colors: { name: string; hex: string }[];  // 0–8
  badge: string | null;            // texto libre ≤ 20: "Nuevo", "Últimas unidades"
  status: 'available' | 'sold_out' | 'hidden';
  featured: boolean;               // aparece en "Destacados" y en el hero
  createdAt: string;               // ISO 8601; ordena "Más nuevos"
  order: number;                   // orden manual dentro de la categoría
}

interface ProductImage {
  src: string;                     // "images/chaqueta-acolchada-negra-1.webp" (relativo a /catalog/)
  srcSm: string;                   // versión de 480 px
  alt: string;                     // obligatorio
  width: number;                   // del archivo de 1200 px; evita saltos de layout
  height: number;
}
```

Reglas: IDs en minúsculas, sin tildes, con guiones; nombres de imagen `{productId}-{n}.webp` y `{productId}-{n}-sm.webp`; `hidden` no aparece en el sitio público pero se conserva. Peso estimado del JSON con ~60 productos: decenas de KB.

## 8. Diseño visual

### 8.1 Concepto: "Editorial de distrito"

Una revista de moda urbana: fondo hueso cálido, tipografía serif en itálica con mucho contraste, bloques negros tinta y un rojo intenso como único acento llamativo. La fotografía del producto manda; la interfaz la enmarca.

Dos fuentes de evidencia para la propuesta:

1. **Las fotos**: extraje los colores dominantes de las 65 imágenes (cuantización por imagen y agregado). Predominan el negro de las prendas y el rack (`#0C0C0C`, `#242424`), los beige/arena de pared y piso (`#B49C84`, `#CCB49C`, `#E4CC9C`) y oliva/taupe (`#84846C`, `#6C6C54`).
2. **La voz de la marca**: los nombres de carpeta usan serif en negrita (𝐂𝐇𝐀𝐋𝐄𝐂𝐎), serif itálica (𝑪𝑯𝑨𝑸𝑼𝑬𝑻𝑨) y versalitas (ᴄʜᴀǫᴜᴇᴛᴀ). La tipografía propuesta traslada ese gusto a la web.

### 8.2 Paleta

Contraste calculado con la fórmula de luminancia relativa de WCAG 2.x.

| Token | Hex | Uso | Contraste verificado |
|---|---|---|---|
| `--cd-ink` | `#111111` | Texto principal, header de anuncios, hero, footer, botón secundario | 17,07:1 sobre `bone` |
| `--cd-bone` | `#F7F3EC` | Fondo general; texto sobre `ink` y `red` | 6,25:1 sobre `red` |
| `--cd-sand-100` | `#EFE6D8` | Fondo de tarjetas e imágenes, superficies | `ink` sobre él: 15,27:1 |
| `--cd-sand-300` | `#D9C7AB` | Bordes y separadores (decorativo, nunca texto) | 1,49:1 sobre `bone` → solo decorativo |
| `--cd-taupe` | `#6B6155` | Texto secundario: categoría, metadatos | 5,48:1 sobre `bone`; 4,90:1 sobre `sand-100` |
| `--cd-red` | `#B3122B` | **Acento**: CTA principal, ofertas, chip activo, precio rebajado | 6,25:1 como texto sobre `bone`; `bone` sobre él 6,25:1 |
| `--cd-brass` | `#B08A4E` | Detalles de lujo **solo sobre fondos oscuros** (filetes, estrella, subrayados) | 5,93:1 sobre `ink`; 2,88:1 sobre `bone` → no usar ahí |
| `--cd-brass-700` | `#8A6A36` | Variante de `brass` para texto sobre fondo claro | 4,53:1 sobre `bone` |
| `--cd-olive` | `#5C5C43` | Badge "Nuevo" (con texto `bone`) | `bone` sobre él: 6,19:1 |

Regla de uso: 70 % hueso/arena, 20 % tinta, ≤10 % rojo. El rojo aparece en lo que se debe tocar (CTA, filtros activos) y en ofertas; no en decoración.

### 8.3 Tipografía

| Rol | Fuente | Estilo |
|---|---|---|
| Logo, titulares, nombre en detalle | Playfair Display | 700/900, itálica para énfasis |
| Interfaz y texto | Inter (variable) | 400–600 |
| Etiquetas / *eyebrows* | Inter | 600, mayúsculas, `letter-spacing: .22em`, 12 px (efecto versalitas) |
| Precios | Inter | 600, `font-variant-numeric: tabular-nums` |

Escala fluida: display `clamp(2.5rem, 6vw + 1rem, 6rem)`; H2 `clamp(1.75rem, 2.5vw + 1rem, 2.75rem)`; cuerpo `1rem / 1.55`; pequeño `0.8125rem`.

### 8.4 Logo *Chloe District*

No recibí un archivo de logo **[Pendiente P-03]**. Propuesta tipográfica (ver la vista previa):

- **Horizontal** (header): "Chloe" en Playfair Display 900 itálica + filete vertical + "DISTRICT" en Inter 600 con tracking amplio.
- **Apilada** (hero, footer): "Chloe" grande encima de "DISTRICT" justificado al mismo ancho.
- **Monograma "CD"** (favicon, avatar de redes, marca de agua de carga).
- Versiones tinta sobre hueso y hueso sobre tinta; detalle `brass` solo en la versión oscura.
- Entrega: componente React con SVG. Al aprobarse, convertir el texto a trazos para no depender de la fuente.

Si existe un logo oficial, sustituye esta propuesta y la paleta se ajusta a él.

### 8.5 Estructura de páginas

**Inicio / catálogo (`/`)**

1. Barra de anuncios (tinta, texto hueso, separadores `brass`) con desplazamiento suave. Texto por definir con el dueño.
2. Header *sticky*: logo, buscador, favoritos (con contador) y WhatsApp.
3. Hero en bloque tinta: titular serif grande con una palabra en itálica roja, subtítulo, CTA "Ver catálogo" (rojo) y "Escríbenos" (contorno), y un collage de 3 productos destacados en marcos tipo polaroid ligeramente rotados.
4. Mosaico de categorías: tarjetas con foto y nombre grande en serif.
5. Barra de categorías *sticky* (chips desplazables con contador) + barra de herramientas: n.º de resultados, orden, botón "Filtros".
6. Grilla de productos.
7. Footer tinta: logo apilado, enlaces, redes, aviso de pedidos por WhatsApp.

**Detalle (`/p/:id`)**: galería (desliza en móvil con `scroll-snap`, miniaturas en escritorio, pantalla completa al tocar), categoría, nombre en serif, precio (y precio anterior tachado), colores, tallas, descripción, CTA "Pedir por WhatsApp" (mensaje: producto, talla, color y enlace), compartir (Web Share API; si no existe, copiar enlace) y "También te puede gustar" (misma categoría).

**Favoritos (`/favoritos`)**: grilla de favoritos del dispositivo o estado vacío con CTA.

**Admin (`/admin`)**: §6.3.

### 8.6 Componentes clave

- **Tarjeta de producto**: imagen 4:5 (`object-fit: cover`) sobre `sand-100`; en escritorio, al pasar el cursor hace *crossfade* a la segunda foto y un zoom de 1,03; badge arriba a la izquierda (tinta; rojo si es oferta; oliva si es "Nuevo"); corazón arriba a la derecha; debajo: categoría (*eyebrow* taupe), nombre, precio y puntos de color. Agotado: imagen desaturada y badge "Agotado".
- **Chips de categoría**: contorno tinta; activo en rojo con texto hueso.
- **Botones**: principal rojo/hueso; secundario tinta/hueso; terciario solo texto con subrayado `brass-700`. Esquinas rectas (radio 2 px): más editorial que redondeado.
- **Filtros**: en móvil *bottom sheet*; en escritorio panel lateral. Talla, color, rango de precio, "solo disponibles", "limpiar".
- **Estados**: *skeleton* con brillo en arena durante la carga, vacío con ilustración tipográfica, error con "Reintentar".
- **Botón flotante de WhatsApp** en móvil (tinta, ícono hueso).
- **Íconos**: set mínimo en SVG en línea (búsqueda, corazón, WhatsApp, filtro, cerrar, flechas, compartir).

### 8.7 Movimiento

Transiciones de 150–300 ms con `cubic-bezier(.2,.7,.2,1)`; entrada escalonada de tarjetas al hacer scroll (`IntersectionObserver`); View Transitions API del navegador como mejora progresiva entre listado y detalle. Todo se desactiva con `prefers-reduced-motion: reduce`.

## 9. Responsive

Mobile-first. Contenedor máx. 1440 px.

| Rango | Grilla | Margen lateral | Header | Filtros | Detalle |
|---|---|---|---|---|---|
| < 640 px | 2 columnas, separación 12 px | 16 px | Logo + íconos; buscador desplegable | *Bottom sheet* | Página completa, galería deslizable, CTA fijo abajo |
| 640–1023 px | 3 columnas | 24 px | Buscador visible | Panel lateral | 1 columna con galería grande |
| ≥ 1024 px | 4 columnas (5 desde 1440 px) | 40 px | Completo | Panel lateral | 2 columnas: galería 7/12, info *sticky* 5/12 |

Objetivos táctiles ≥ 44 × 44 px (40 px en el header por debajo de 380 px, donde también se compacta el tracking de "DISTRICT"). Sin scroll horizontal de página desde 320 px (los chips sí se desplazan dentro de su barra).

## 10. Requisitos funcionales del sitio público

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RF-01 | Listar productos `available` y `sold_out` (estos al final si `showSoldOut`); nunca `hidden` | Un producto `hidden` no aparece en ninguna vista pública |
| RF-02 | Filtrar por categoría | Al tocar un chip la grilla y el contador se actualizan sin recargar |
| RF-03 | Buscar por texto en nombre, descripción y categoría, sin distinguir mayúsculas ni tildes | "BUSOS" encuentra "Busos"; "pantalon" encuentra "Pantalón" |
| RF-04 | Filtros de talla, color, rango de precio y "solo disponibles" | Combinables; "Limpiar" restablece todo |
| RF-05 | Orden: destacados (por defecto), más nuevos, precio ↑, precio ↓ | Productos sin precio van al final en órdenes por precio |
| RF-06 | Estado de filtros/orden/búsqueda en la URL | Copiar y abrir la URL reproduce la misma vista |
| RF-07 | Precio en COP: `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`; `null` → "Consultar precio" | Test unitario con valores de ejemplo |
| RF-08 | Detalle con galería, tallas, colores y CTA de WhatsApp | El enlace `wa.me` incluye nombre, talla, color y URL del producto |
| RF-09 | Favoritos en `localStorage` con contador en el header | Persisten al recargar; si `localStorage` falla, la app sigue funcionando |
| RF-10 | Compartir producto | Web Share API si existe; si no, copia el enlace y muestra confirmación |
| RF-11 | Título y descripción por ruta (`<title>`/`<meta>` en componentes, soportado por React 19) | El título de la pestaña cambia al abrir un producto |
| RF-12 | Estados de carga, vacío y error | Simulando fallo del `fetch` aparece el error con "Reintentar" |

## 11. Requisitos no funcionales

- **Accesibilidad (WCAG 2.2 AA)**: contrastes de la §8.2; foco visible (contorno `red` 2 px con separación); navegación completa por teclado; *bottom sheet* y visor con gestión de foco y `Escape`; `alt` obligatorio; `lang="es"`.
- **Rendimiento** (objetivos, se miden con Lighthouse móvil en el build publicado): LCP < 2,5 s, CLS < 0,1, puntaje ≥ 90. Medios: imágenes WebP 480/1200 con `srcset` y `sizes`, `width`/`height` declarados, `loading="lazy"` salvo las del primer pantallazo, fuentes con `font-display: swap` y solo los pesos usados, admin en *chunk* separado.
- **Compatibilidad**: últimas 2 versiones de Chrome, Edge, Safari (macOS e iOS) y Firefox, y Chrome Android. La escritura directa del admin solo en Chrome/Edge de escritorio (§6.1).
- **Robustez**: todo acceso a `localStorage`/IndexedDB envuelto en `try/catch`; la app pública funciona sin almacenamiento.

## 12. Hosting y despliegue **[Pendiente P-02]**

Cualquier hosting estático sirve. Recomendación por defecto: **GitHub Pages** con un workflow de GitHub Actions que ejecute `npm ci && npm run build` y publique `dist/` en cada push a `main`, porque el repositorio ya está en GitHub (remoto verificado). GitHub Actions solo compila; no es un servicio que el sitio use en tiempo de ejecución.

Implicaciones según el hosting:

| Hosting | Base de Vite | Rutas |
|---|---|---|
| GitHub Pages sin dominio propio | `/ChloeDistrictShop/` | Rutas con hash (`/#/p/:id`), porque Pages no reescribe rutas a `index.html` |
| GitHub Pages con dominio propio | `/` | Igual que arriba |
| Netlify / Vercel / Cloudflare Pages | `/` | Rutas limpias (`/p/:id`) con una regla de reescritura estática |

## 13. Estructura del proyecto

```
docs/
  SPEC.md
  design-preview.html
  preview-assets/              # miniaturas usadas solo por la vista previa
public/
  catalog/
    catalog.json               # fuente de verdad del contenido
    images/                    # *.webp (1200 px) y *-sm.webp (480 px)
  favicon.svg
scripts/
  import-photos.mjs            # importación inicial con sharp (solo local)
src/
  main.tsx
  app/                         # router, layout, proveedores
  catalog/                     # schema.ts (Zod), loader, filtros, formato de precio
  components/                  # ProductCard, CategoryChips, FilterSheet, Gallery, Logo…
  pages/                       # Home, ProductDetail, Favorites, NotFound
  admin/                       # carga diferida: editor, imágenes, borrador, publicar
  styles/                      # tokens.css, reset.css, typography.css
  test/
```

## 14. Importación inicial

`scripts/import-photos.mjs` (Node + sharp, solo en la máquina del desarrollador):

1. Lee `Chloe District/` y asigna categoría según la tabla de la §4.
2. Excluye las 8 fotos de proveedor (lista configurable en el script).
3. Genera `{id}-1.webp` (1200 px) y `{id}-1-sm.webp` (480 px), respetando EXIF.
4. Crea productos con nombre provisional descriptivo, `price: null`, `status: 'available'`, `alt` borrador y `createdAt` = fecha de importación.
5. Escribe `public/catalog/catalog.json` validado con el esquema.

Después, nombres, precios, tallas, colores y descripciones se completan desde `/admin`. El script se puede reejecutar sin pisar productos ya editados (solo agrega fotos nuevas).

## 15. Preguntas abiertas

| ID | Pregunta | Qué decide | Valor por defecto si no hay respuesta |
|---|---|---|---|
| P-01 | ¿Quién mantendrá el catálogo y desde qué equipo? (tú en el computador / el dueño de la tienda desde celular o PC) | Si `/admin` va en producción y qué flujo de publicación se prioriza | Admin incluido en producción (*chunk* separado), ambos flujos |
| P-02 | ¿Dónde se publicará y con qué dominio? | Base de Vite, tipo de rutas, workflow de deploy | GitHub Pages + rutas con hash |
| P-03 | ¿Existe un logo oficial (SVG/PNG/AI)? | Identidad y, posiblemente, paleta | Logo tipográfico de la §8.4 |
| P-04 | Moneda, número de WhatsApp de pedidos e Instagram | Formato de precio y CTA | COP; WhatsApp e Instagram ocultos hasta configurarse |
| P-05 | ¿Hay lista de precios, tallas y colores por producto? | Si se cargan en la importación o después en el admin | `price: null` ("Consultar precio") |
| P-06 | ¿Se muestran nombres de marca en productos, filtros o SEO? | Si el modelo lleva campo `brand` y filtro de marca | Sin campo de marca; nombres descriptivos (ver R-01) |
| P-07 | ¿Se excluyen las 8 fotos de proveedor y la pieza del globo? | Contenido inicial | Excluidas hasta tener fotos propias |
| P-08 | ¿Confirmas las categorías de la §4, incluida "Polos" para la carpeta sin nombre? | Navegación | Categorías de la §4 |
| P-09 | Textos de la marca: frase del hero, barra de anuncios, ciudad, horario, envíos | Copys | Textos neutros marcados "por definir" |

## 16. Riesgos y consideraciones

| ID | Riesgo | Mitigación |
|---|---|---|
| R-01 | **Marcas de terceros.** Las fotos muestran logos y estampados de marcas registradas y la etiqueta "Top Quality". No puedo verificar su procedencia. Usar esos nombres en títulos, filtros o metadatos puede generar reclamaciones de marca y retiros del hosting | Decisión del negocio (P-06). Por defecto: nombres descriptivos sin marcas y sin filtro de marca. Si los productos son originales y hay autorización, se agrega `brand` |
| R-02 | Sin backend, publicar requiere subir archivos | Flujo de un clic en Chrome/Edge + .zip universal (§6) |
| R-03 | Si dos personas editan a la vez, la última publicación sobrescribe la otra | Comparación de `updatedAt` antes de escribir y aviso; acordar un solo editor |
| R-04 | El borrador vive en el navegador: se pierde si se borran los datos del sitio | Aviso de cambios sin publicar y exportación .zip como respaldo |
| R-05 | Las fotos actuales tienen encuadres y proporciones distintas | Recorte 4:5 en tarjeta, foto completa en detalle; recomendación de guía de fotos (fondo y encuadre fijos) |
| R-06 | En una SPA, WhatsApp/Instagram muestran la misma vista previa para todos los enlaces | Open Graph global con logo y foto de marca; prerender por producto en una v2 |
| R-07 | Las versiones mayores recientes (Vite 8, React Router 8, TypeScript 7, Vitest 5) pueden tener cambios que no he revisado | Leer las notas de versión al hacer el scaffolding; fijar versiones en `package-lock.json` |

## 17. Plan de implementación

Sin estimaciones de tiempo: se acuerdan cuando se cierren las preguntas abiertas.

| Fase | Entregable | Criterio de aceptación |
|---|---|---|
| F0 · Base | Scaffolding Vite `react-ts`, tokens CSS, fuentes, router, layout vacío, workflow de build | `npm run build` sin errores; la página muestra header y footer con el logo en 360 px y 1440 px |
| F1 · Datos | Esquema Zod, `import-photos.mjs`, `catalog.json` inicial, loader con estados | El catálogo importado pasa la validación; tests del esquema en verde |
| F2 · Catálogo | Inicio, hero, mosaico de categorías, grilla, chips, búsqueda, filtros, orden, estado en URL | RF-01 a RF-07 cumplidos con tests |
| F3 · Detalle | Galería, tallas, colores, WhatsApp, compartir, favoritos, relacionados | RF-08 a RF-11; navegación por teclado completa |
| F4 · Admin | CRUD, imágenes en el navegador, borrador en IndexedDB, publicar (disco y .zip), importar | Crear, editar y borrar un producto con foto, publicar, hacer push y verlo en el sitio |
| F5 · Pulido y deploy | Animaciones, accesibilidad, rendimiento, metadatos, Open Graph global, deploy | Lighthouse móvil ≥ 90 en el build publicado; sin errores de consola; revisión en iPhone y Android reales |

## 18. Definición de terminado (v1)

- Todos los RF de la §10 con criterio de aceptación comprobado.
- `npm run build`, `npm run lint` y `npm test` en verde en CI.
- Sitio publicado en la URL acordada y catálogo editado de punta a punta con el admin.
- Este SPEC actualizado con las respuestas de la §15 y las decisiones tomadas durante el desarrollo.
