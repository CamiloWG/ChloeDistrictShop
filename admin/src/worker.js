// Worker del panel web de Chloe District (SPEC §21, D-09, D-10).
// - Los archivos del panel (dist/) los sirve la capa de assets; /api/* pasa primero por aquí.
// - Toda llamada a /api exige una credencial válida de Cloudflare Access y un correo permitido.
// - Las escrituras exigen JSON y Origin = ADMIN_ORIGIN (protección CSRF).
import { catalogSchema } from '../../src/catalog/schema.ts'
import { AuthError, verifyAccess } from './access.js'
import { ConflictError, createGitHub, GitHubError } from './github.js'

const MAX_BODY_BYTES = 30 * 1024 * 1024
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_PATH = /^images\/[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{8}(?:-sm)?\.(?:webp|jpg)$/

// _headers no aplica a respuestas generadas por el Worker: las cabeceras van aquí.
const API_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'same-origin',
}

const json = (data, status = 200) => Response.json(data, { status, headers: API_HEADERS })

function referencedImages(catalog) {
  const paths = new Set()
  for (const p of catalog.products) for (const img of p.images) paths.add(img.src).add(img.srcSm)
  return paths
}

// El correo del editor NO se escribe en el historial de git (puede ser público);
// quién entró y cuándo queda en los registros de Cloudflare Access.
function commitMessage(summary) {
  const clean = String(summary ?? '')
    .replace(/[^\p{L}\p{N} ,.:;()+-]/gu, '')
    .trim()
    .slice(0, 120)
  return `Catálogo: ${clean || 'actualización'}\n\nPublicado desde el panel web (admin.chloedistrict.com).`
}

async function handleApi(request, env, deps) {
  const url = new URL(request.url)
  const { email } = await verifyAccess(request, env, deps)

  if (url.pathname === '/api/session' && request.method === 'GET') {
    return json({ email, branch: env.GH_BRANCH })
  }

  if (url.pathname === '/api/catalog' && request.method === 'GET') {
    const gh = createGitHub(env, deps)
    const { data, catalogSha, headSha } = await gh.getCatalog()
    const parsed = catalogSchema.safeParse(data)
    if (!parsed.success) return json({ error: 'El catalog.json del repositorio no es válido' }, 502)
    return json({ catalog: parsed.data, catalogSha, headSha, branch: env.GH_BRANCH })
  }

  if (url.pathname === '/api/publish' && request.method === 'POST') {
    // CSRF: solo desde el propio panel y con JSON (fuerza preflight CORS en otros orígenes).
    if (request.headers.get('Origin') !== env.ADMIN_ORIGIN) return json({ error: 'Origen no permitido' }, 403)
    if (!(request.headers.get('Content-Type') ?? '').startsWith('application/json')) {
      return json({ error: 'Se esperaba JSON' }, 415)
    }
    const length = Number(request.headers.get('Content-Length') ?? 0)
    if (length > MAX_BODY_BYTES) return json({ error: 'La publicación es demasiado grande' }, 413)

    let body
    try {
      body = await request.json()
    } catch {
      return json({ error: 'JSON inválido' }, 400)
    }

    const parsed = catalogSchema.safeParse(body?.catalog)
    if (!parsed.success) {
      return json({ error: 'El catálogo no pasó la validación', issues: parsed.error.issues.slice(0, 10) }, 422)
    }
    if (typeof body.baseCatalogSha !== 'string' || !/^[0-9a-f]{40,64}$/.test(body.baseCatalogSha)) {
      return json({ error: 'Falta la versión base del catálogo' }, 400)
    }

    const catalog = { ...parsed.data, updatedAt: new Date().toISOString() }
    const referenced = referencedImages(catalog)
    const images = new Map()
    for (const item of Array.isArray(body.images) ? body.images : []) {
      if (typeof item?.path !== 'string' || !IMAGE_PATH.test(item.path)) {
        return json({ error: `Nombre de foto no permitido: ${String(item?.path).slice(0, 80)}` }, 400)
      }
      if (typeof item.base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(item.base64)) {
        return json({ error: `Contenido inválido en ${item.path}` }, 400)
      }
      if ((item.base64.length * 3) / 4 > MAX_IMAGE_BYTES) return json({ error: `${item.path} supera 5 MB` }, 413)
      images.set(item.path, item.base64)
    }

    const gh = createGitHub(env, deps)
    const result = await gh.publish({
      catalogText: JSON.stringify(catalog, null, 2) + '\n',
      referenced,
      images,
      baseCatalogSha: body.baseCatalogSha,
      message: commitMessage(body.summary),
    })
    return json({ ...result, catalog, branch: env.GH_BRANCH })
  }

  return json({ error: 'Ruta de API inexistente' }, 404)
}

export default {
  /** deps solo se inyecta en pruebas (fetch simulado y reloj). */
  async fetch(request, env, _ctx, deps = {}) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)

    try {
      return await handleApi(request, env, deps)
    } catch (error) {
      if (error instanceof AuthError) return json({ error: error.message }, error.status)
      if (error instanceof ConflictError) return json({ error: error.message, conflict: true }, 409)
      if (error instanceof GitHubError) {
        console.error(error.message)
        const status = error.status === 400 || error.status === 500 ? error.status : 502
        return json({ error: status === 502 ? 'GitHub respondió con un error; inténtalo de nuevo' : error.message }, status)
      }
      console.error(error)
      return json({ error: 'Error interno del panel' }, 500)
    }
  },
}
