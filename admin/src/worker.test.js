// @vitest-environment node
// Pruebas del Worker del panel web (SPEC §21.3, W2): Access, CSRF y publicación contra un GitHub simulado.
import { generateKeyPairSync } from 'node:crypto'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetJwksCache, verifyAccess } from './access.js'
import { base64UrlEncode, importRsaPrivateKey, pemToPkcs8, signJwtRs256 } from './crypto.js'
import worker from './worker.js'

const TEAM = 'equipo-prueba.cloudflareaccess.com'
const AUD = 'aud-de-prueba'
const ORIGIN = 'https://admin.chloedistrict.com'
const EDITOR = 'editor@ejemplo.test'

/* ───────── Claves de prueba ───────── */
const ghKeyPkcs1 = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
}).privateKey

const accessKeys = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  true,
  ['sign', 'verify'],
)
const accessJwk = { ...(await crypto.subtle.exportKey('jwk', accessKeys.publicKey)), kid: 'kid-1' }
const otherKeys = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  true,
  ['sign', 'verify'],
)

const nowSec = () => Math.floor(Date.now() / 1000)
async function accessToken(overrides = {}, { key = accessKeys.privateKey, kid = 'kid-1' } = {}) {
  return signJwtRs256(
    { aud: [AUD], iss: `https://${TEAM}`, email: EDITOR, exp: nowSec() + 3600, nbf: nowSec() - 10, iat: nowSec(), ...overrides },
    key,
    { kid },
  )
}

/* ───────── Catálogo de prueba ───────── */
const product = (id, images) => ({
  id,
  name: `Producto ${id}`,
  brand: null,
  categoryId: 'chaquetas',
  price: 100000,
  compareAtPrice: null,
  description: '',
  images: images.map((h) => ({ src: `images/${id}-${h}.webp`, srcSm: `images/${id}-${h}-sm.webp`, alt: 'Foto', width: 960, height: 1200 })),
  sizes: [],
  colors: [],
  badge: null,
  status: 'available',
  featured: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  order: 1,
})
const catalog = (products) => ({
  schemaVersion: 1,
  updatedAt: '2026-12-02T10:00:00.000Z',
  store: { name: 'Chloe District', currency: 'COP', whatsapp: null, instagram: null, announcements: [], showSoldOut: true },
  categories: [{ id: 'chaquetas', name: 'Chaquetas', order: 1 }],
  products,
})
const b64 = (text) => Buffer.from(text, 'utf8').toString('base64')
const SHA = (n) => n.repeat(40).slice(0, 40)

/* ───────── GitHub simulado ───────── */
function fakeGitHub() {
  const gh = {
    head: SHA('a'),
    catalogSha: SHA('c'),
    catalogText: JSON.stringify(catalog([product('chaqueta', ['11111111'])])),
    files: ['public/catalog/images/chaqueta-11111111.webp', 'public/catalog/images/chaqueta-11111111-sm.webp', 'public/catalog/images/vieja-22222222.webp'],
    blobs: [],
    trees: [],
    commits: [],
    refUpdates: 0,
    failRefOnce: false,
    tokenRequests: 0,
  }
  gh.fetch = async (url, init = {}) => {
    const u = new URL(url)
    const method = init.method ?? 'GET'
    const body = init.body ? JSON.parse(init.body) : null
    const ok = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })

    if (u.host === TEAM) return ok({ keys: [accessJwk] })
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/installation') return ok({ id: 42 })
    if (u.pathname === '/app/installations/42/access_tokens') {
      gh.tokenRequests++
      return ok({ token: 'ghs_token_de_prueba', expires_at: new Date(Date.now() + 3600e3).toISOString() }, 201)
    }
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/git/ref/heads/pruebas') return ok({ object: { sha: gh.head } })
    if (u.pathname.startsWith('/repos/CamiloWG/ChloeDistrictShop/git/commits/') && method === 'GET') return ok({ tree: { sha: SHA('t') } })
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/contents/public/catalog/catalog.json') {
      const ref = u.searchParams.get('ref')
      if (ref === SHA('e')) return ok({ sha: SHA('n'), encoding: 'base64', content: b64('{}') })
      return ok({ sha: gh.catalogSha, encoding: 'base64', content: b64(gh.catalogText) })
    }
    if (u.pathname.startsWith('/repos/CamiloWG/ChloeDistrictShop/git/trees/') && method === 'GET') {
      return ok({ tree: gh.files.map((path) => ({ path, type: 'blob' })) })
    }
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/git/blobs') {
      gh.blobs.push(body)
      return ok({ sha: SHA(String(gh.blobs.length)) }, 201)
    }
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/git/trees' && method === 'POST') {
      gh.trees.push(body)
      return ok({ sha: SHA('d') }, 201)
    }
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/git/commits' && method === 'POST') {
      gh.commits.push(body)
      return ok({ sha: SHA('e'), html_url: 'https://github.com/CamiloWG/ChloeDistrictShop/commit/eee' }, 201)
    }
    if (u.pathname === '/repos/CamiloWG/ChloeDistrictShop/git/refs/heads/pruebas' && method === 'PATCH') {
      gh.refUpdates++
      if (gh.failRefOnce) {
        gh.failRefOnce = false
        return ok({ message: 'Update is not a fast forward' }, 422)
      }
      if (body.force !== false) return ok({ message: 'se esperaba force:false' }, 400)
      return ok({ object: { sha: body.sha } })
    }
    return ok({ message: `no simulado: ${method} ${u.pathname}` }, 404)
  }
  return gh
}

const baseEnv = (extra = {}) => ({
  ACCESS_TEAM_DOMAIN: TEAM,
  ACCESS_AUD: AUD,
  ALLOWED_EMAILS: `otro@ejemplo.test, ${EDITOR.toUpperCase()}`,
  ADMIN_ORIGIN: ORIGIN,
  GH_APP_CLIENT_ID: 'Iv23prueba',
  GH_APP_PRIVATE_KEY: ghKeyPkcs1,
  GH_OWNER: 'CamiloWG',
  GH_REPO: 'ChloeDistrictShop',
  GH_BRANCH: 'pruebas',
  CATALOG_PATH: 'public/catalog',
  ASSETS: { fetch: async (r) => new Response(`asset:${new URL(r.url).pathname}`) },
  ...extra,
})

async function call(path, { method = 'GET', token, body, origin = ORIGIN, type = 'application/json', env, gh } = {}) {
  const headers = new Headers()
  if (token) headers.set('Cf-Access-Jwt-Assertion', token)
  if (body !== undefined) {
    headers.set('Content-Type', type)
    headers.set('Origin', origin)
  }
  const req = new Request(`${ORIGIN}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const res = await worker.fetch(req, env ?? baseEnv(), {}, { fetchImpl: gh.fetch })
  return { status: res.status, data: await res.json().catch(() => null), headers: res.headers }
}

beforeEach(() => resetJwksCache())

describe('crypto', () => {
  it('convierte la clave PKCS#1 de GitHub a PKCS#8 y firma un JWT', async () => {
    expect(ghKeyPkcs1).toContain('BEGIN RSA PRIVATE KEY')
    const key = await importRsaPrivateKey(ghKeyPkcs1)
    const jwt = await signJwtRs256({ iss: 'x' }, key)
    expect(jwt.split('.')).toHaveLength(3)
    expect(pemToPkcs8(ghKeyPkcs1.replace(/\n/g, '\\n')).length).toBeGreaterThan(1000) // clave pegada en una línea
  })
})

describe('verifyAccess', () => {
  const env = baseEnv()
  const check = async (token) => {
    const gh = fakeGitHub()
    const req = new Request(`${ORIGIN}/api/session`, { headers: token ? { 'Cf-Access-Jwt-Assertion': token } : {} })
    return verifyAccess(req, env, { fetchImpl: gh.fetch })
  }

  it('acepta una credencial válida (correo sin distinguir mayúsculas)', async () => {
    await expect(check(await accessToken())).resolves.toMatchObject({ email: EDITOR })
  })
  it('rechaza sin credencial, con firma ajena, kid desconocido, aud/iss ajenos o vencida', async () => {
    await expect(check(null)).rejects.toMatchObject({ status: 401 })
    await expect(check(await accessToken({}, { key: otherKeys.privateKey }))).rejects.toThrow('Firma de Access inválida')
    await expect(check(await accessToken({}, { kid: 'otro' }))).rejects.toThrow('Clave de firma desconocida')
    await expect(check(await accessToken({ aud: ['otra-app'] }))).rejects.toThrow('no es de esta aplicación')
    await expect(check(await accessToken({ iss: 'https://otro.cloudflareaccess.com' }))).rejects.toThrow('Emisor')
    await expect(check(await accessToken({ exp: nowSec() - 3600 }))).rejects.toThrow('Sesión vencida')
  })
  it('rechaza correos fuera de ALLOWED_EMAILS (403) y exige configurarlo', async () => {
    await expect(check(await accessToken({ email: 'intruso@ejemplo.test' }))).rejects.toMatchObject({ status: 403 })
    const gh = fakeGitHub()
    const req = new Request(`${ORIGIN}/api/session`, { headers: { 'Cf-Access-Jwt-Assertion': await accessToken() } })
    await expect(verifyAccess(req, baseEnv({ ALLOWED_EMAILS: '' }), { fetchImpl: gh.fetch })).rejects.toMatchObject({ status: 500 })
  })
})

describe('worker', () => {
  it('sirve los assets fuera de /api y protege /api', async () => {
    const gh = fakeGitHub()
    const res = await worker.fetch(new Request(`${ORIGIN}/admin/producto/x`), baseEnv(), {}, { fetchImpl: gh.fetch })
    expect(await res.text()).toBe('asset:/admin/producto/x')
    const noAuth = await call('/api/session', { gh })
    expect(noAuth.status).toBe(401)
    expect(noAuth.headers.get('Cache-Control')).toBe('no-store')
    expect((await call('/api/nada', { gh, token: await accessToken() })).status).toBe(404)
  })

  it('explica errores de configuración: rama inexistente o clave inválida', async () => {
    const gh = fakeGitHub()
    const token = await accessToken()
    const noBranch = await call('/api/catalog', { gh, token, env: baseEnv({ GH_BRANCH: 'no-existe' }) })
    expect(noBranch.status).toBe(500)
    expect(noBranch.data.error).toContain('La rama «no-existe» no existe')
    const badKey = await call('/api/catalog', { gh, token, env: baseEnv({ GH_APP_PRIVATE_KEY: 'basura' }) })
    expect(badKey.data.error).toContain('GH_APP_PRIVATE_KEY no es una clave')
  })

  it('GET /api/catalog devuelve el catálogo y su SHA', async () => {
    const gh = fakeGitHub()
    const { status, data } = await call('/api/catalog', { gh, token: await accessToken() })
    expect(status).toBe(200)
    expect(data.catalogSha).toBe(SHA('c'))
    expect(data.catalog.products).toHaveLength(1)
  })

  it('POST /api/publish exige el Origin del panel y JSON (CSRF)', async () => {
    const gh = fakeGitHub()
    const token = await accessToken()
    expect((await call('/api/publish', { method: 'POST', gh, token, body: {}, origin: 'https://malicioso.test' })).status).toBe(403)
    expect((await call('/api/publish', { method: 'POST', gh, token, body: {}, type: 'text/plain' })).status).toBe(415)
    expect((await call('/api/publish', { method: 'POST', gh, token, body: { catalog: { x: 1 } } })).status).toBe(422)
  })

  it('publica en un solo commit: sube fotos nuevas, omite las existentes y borra huérfanas', async () => {
    const gh = fakeGitHub()
    const next = catalog([product('chaqueta', ['11111111']), product('nuevo', ['33333333'])])
    const { status, data } = await call('/api/publish', {
      method: 'POST',
      gh,
      token: await accessToken(),
      body: {
        catalog: next,
        baseCatalogSha: SHA('c'),
        summary: '1 nuevo(s) <script>',
        images: [
          { path: 'images/nuevo-33333333.webp', base64: b64('big') },
          { path: 'images/nuevo-33333333-sm.webp', base64: b64('small') },
          { path: 'images/chaqueta-11111111.webp', base64: b64('ya existe') },
        ],
      },
    })
    expect(status).toBe(200)
    expect(data).toMatchObject({ commitSha: SHA('e'), catalogSha: SHA('n'), added: 2, deleted: 1 })
    expect(gh.blobs).toHaveLength(2) // la foto de "chaqueta" ya existía: no se vuelve a subir
    const entries = gh.trees[0].tree
    expect(gh.trees[0].base_tree).toBe(SHA('t'))
    expect(entries.find((e) => e.path === 'public/catalog/catalog.json').content).toContain('"nuevo"')
    expect(entries.filter((e) => e.sha === null).map((e) => e.path)).toEqual(['public/catalog/images/vieja-22222222.webp'])
    expect(gh.commits[0].parents).toEqual([SHA('a')])
    expect(gh.commits[0].message).toMatch(/^Catálogo: 1 nuevo\(s\) script/)
    expect(gh.commits[0].message).not.toContain(EDITOR)
    expect(gh.tokenRequests).toBe(1)
  })

  it('responde 409 si el catálogo cambió en GitHub desde que se abrió el panel', async () => {
    const gh = fakeGitHub()
    const { status, data } = await call('/api/publish', {
      method: 'POST',
      gh,
      token: await accessToken(),
      body: { catalog: catalog([product('chaqueta', ['11111111'])]), baseCatalogSha: SHA('f'), images: [] },
    })
    expect(status).toBe(409)
    expect(data.conflict).toBe(true)
    expect(gh.commits).toHaveLength(0)
  })

  it('si la rama avanzó por otros archivos, rehace el commit una vez sin forzar', async () => {
    const gh = fakeGitHub()
    gh.failRefOnce = true
    const { status } = await call('/api/publish', {
      method: 'POST',
      gh,
      token: await accessToken(),
      body: { catalog: catalog([product('chaqueta', ['11111111'])]), baseCatalogSha: SHA('c'), images: [] },
    })
    expect(status).toBe(200)
    expect(gh.refUpdates).toBe(2)
    expect(gh.commits).toHaveLength(2)
  })

  it('rechaza nombres de foto peligrosos y fotos referenciadas que no existen', async () => {
    const gh = fakeGitHub()
    const token = await accessToken()
    const bad = await call('/api/publish', {
      method: 'POST',
      gh,
      token,
      body: { catalog: catalog([]), baseCatalogSha: SHA('c'), images: [{ path: '../../src/main.tsx', base64: b64('x') }] },
    })
    expect(bad.status).toBe(400)
    const missing = await call('/api/publish', {
      method: 'POST',
      gh,
      token,
      body: { catalog: catalog([product('fantasma', ['44444444'])]), baseCatalogSha: SHA('c'), images: [] },
    })
    expect(missing.status).toBe(400)
    expect(missing.data.error).toContain('Faltan fotos')
  })
})

it('base64UrlEncode no deja relleno', () => {
  expect(base64UrlEncode('ab')).toBe('YWI')
})
