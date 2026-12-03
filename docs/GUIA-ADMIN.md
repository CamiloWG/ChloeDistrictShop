# Guía del panel de catálogo — Chloe District

Esta guía es para quien actualiza los productos (el desarrollador o el dueño de la tienda). No hace falta saber programar.

Hay dos formas de usar el panel:

- **Panel web** en **https://admin.chloedistrict.com**: desde cualquier computador o celular, sin instalar nada. Es la forma recomendada (sección 0).
- **Panel local** con `npm run admin`: respaldo si el panel web no está disponible (secciones 1 y 2).

> El sitio público `chloedistrict.com` no tiene panel. El panel web está protegido con Cloudflare Access: solo entran los correos autorizados, con código por correo y segundo factor.

---

## 0. Panel web (recomendado)

1. Entra a **https://admin.chloedistrict.com**.
2. Escribe tu correo autorizado y el código que te llega (remitente `noreply@notify.cloudflare.com`). Después, el segundo factor (app de autenticación).
3. Haz tus cambios igual que en el panel local (productos, fotos, categorías, ajustes). El borrador se guarda en tu navegador mientras trabajas.
4. Pulsa **Guardar cambios → Publicar**. El panel crea el cambio en GitHub y Cloudflare actualiza el sitio en unos minutos. No hace falta GitHub Desktop.
5. Si aparece **"No se publicó: el catálogo cambió…"**, otra persona publicó antes que tú. Pulsa **Recargar**, restaura tu borrador, revisa que no borre lo que publicó la otra persona y vuelve a publicar. Lo ideal es que edite una sola persona a la vez.
6. Al terminar puedes pulsar **Salir**, arriba. La sesión dura 24 horas.

---

## 1. Configuración (una sola vez)

Hazla con ayuda del desarrollador la primera vez.

1. **Instala Node.js** (versión LTS, 22.12 o más reciente) desde [nodejs.org](https://nodejs.org).
2. **Instala GitHub Desktop** desde [desktop.github.com](https://desktop.github.com) e inicia sesión con tu cuenta de GitHub.
3. **Pide acceso al repositorio** `CamiloWG/ChloeDistrictShop` (si es privado, el desarrollador te invita como colaborador).
4. En GitHub Desktop: *File → Clone repository* → elige `ChloeDistrictShop` → *Clone*.
5. Abre una terminal en la carpeta del proyecto (en GitHub Desktop: *Repository → Open in Terminal*) y ejecuta una vez:

   ```bash
   npm install
   ```

6. Usa **Google Chrome** o **Microsoft Edge** en el computador: son los navegadores que pueden guardar directo en el proyecto.

---

## 2. Rutina para actualizar el catálogo

### Paso 1 · Trae la última versión

En GitHub Desktop pulsa **Fetch origin** y luego **Pull origin** (si aparece). Así no trabajas sobre una versión vieja.

### Paso 2 · Abre el panel

En la terminal, dentro de la carpeta del proyecto:

```bash
npm run admin
```

Se abre el navegador en `http://localhost:5173/admin`. Deja la terminal abierta mientras trabajas (para cerrar el panel: `Ctrl + C` en la terminal).

### Paso 3 · Haz tus cambios

**Productos** (pestaña principal):

- **Precio, marca y estado** se editan directo en la lista: escribe y pulsa `Enter`.
- Los botones de **Pendientes por completar** filtran los productos sin precio, sin marca o sin tallas.
- **Editar** (lápiz) abre la ficha completa: nombre, categoría, precio de oferta, etiqueta, tallas, colores, descripción y fotos.
- **Nuevo producto** crea uno desde cero.
- **Duplicar** crea una copia *oculta* (útil para el mismo modelo en otra tela).
- La **estrella** marca un producto como destacado: aparece primero y puede salir en la portada.
- Las **flechas** cambian el orden dentro de la categoría.

**Fotos:**

- Arrastra las fotos al recuadro o haz clic para elegirlas (máximo 8 por producto, 15 MB cada una).
- El navegador las optimiza solo; no necesitas editarlas antes.
- La **primera foto es la portada**; con las flechas cambias el orden.
- Escribe una descripción corta de cada foto (la usan los lectores de pantalla).

**Categorías:** renombrar, reordenar, crear o eliminar (solo si están vacías).

**Ajustes de tienda:** número de WhatsApp de pedidos, Instagram, textos de la barra superior y si se muestran los agotados.

> Tus cambios se guardan como **borrador** en el navegador mientras trabajas. Si cierras la pestaña, al volver el panel te ofrece **Restaurar borrador**.

### Paso 4 · Revisa cómo se ve

Pulsa **Ver como cliente**: verás el sitio con tus cambios. Para regresar, **Volver al panel**.

### Paso 5 · Guarda en el proyecto

Pulsa **Guardar cambios**. El panel revisa que no falte nada (por ejemplo, un producto visible sin foto) y te muestra un resumen.

- **Guardar en el proyecto** (Chrome/Edge): la primera vez te pide elegir una carpeta. Elige **`public/catalog`** dentro del proyecto y acepta el permiso de edición. Las siguientes veces la recuerda.
- **Descargar .zip** (cualquier navegador): borra la carpeta `public/catalog` del proyecto, descomprime el archivo dentro de `public/` y pulsa **Recargar desde el proyecto**.

### Paso 6 · Publica

1. En GitHub Desktop verás los archivos cambiados de `public/catalog`. Escribe un resumen (por ejemplo, *"Precios de chaquetas"*) y pulsa **Commit to main** (o a la rama que te indique el desarrollador).
2. Pulsa **Push origin**.
3. Listo: Cloudflare Pages detecta el push, compila y publica el sitio solo en unos minutos. Si quieres ver el avance, entra a tu cuenta de Cloudflare → *Workers & Pages* → el proyecto → *Deployments*.

> Al compartir el enlace de un producto por WhatsApp o redes, la vista previa muestra su foto, nombre y precio. Si ese enlace ya se había compartido antes del cambio, la app puede seguir mostrando la versión anterior un tiempo.

> **Todo cambio pasa por el repositorio.** No subas archivos a mano al hosting: el siguiente despliegue los reemplazaría.

---

## 3. Preguntas frecuentes

**¿Qué pasa si dejo el precio vacío?** El sitio muestra "Consultar precio".

**¿Cómo pongo un producto en oferta?** En la ficha, llena **Precio anterior** con un valor mayor que el precio. La tarjeta mostrará el descuento.

**¿Agotado u oculto?** *Agotado* sigue visible (al final, en gris) si así está en Ajustes; *Oculto* no se muestra al público pero se conserva para volver a activarlo.

**Escribí "HUGO" y quedó "Hugo".** El panel unifica la escritura con la marca que ya usan otros productos para que el filtro de marcas no se duplique.

**El panel dice que el catálogo cambió desde que lo abrí.** Alguien más guardó (o hiciste *Pull*). Si continúas, reemplazas sus cambios. Lo seguro: cierra el panel, haz *Pull*, vuelve a abrirlo y repite tus cambios. Lo ideal es que edite una sola persona a la vez.

**"La carpeta no es public/catalog".** Elegiste otra carpeta. En el diálogo de guardado usa **Elegir otra carpeta** y selecciona `public/catalog`.

**Borré los datos del navegador y perdí el borrador.** El borrador vive en el navegador hasta que guardas. Si vas a hacer muchos cambios, guarda en el proyecto con frecuencia o descarga un .zip de respaldo.

**`npm run admin` dice que el puerto está en uso.** Ya hay un panel abierto en otra terminal: usa esa pestaña o ciérrala con `Ctrl + C`.
