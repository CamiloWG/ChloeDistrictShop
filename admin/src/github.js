// Cliente mínimo de la GitHub App y publicación atómica del catálogo (SPEC §21.1).
// Docs: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-json-web-token-jwt-for-a-github-app
//       https://docs.github.com/en/rest/apps/apps · https://docs.github.com/en/rest/git/trees · https://docs.github.com/en/rest/git/refs
import { importRsaPrivateKey, signJwtRs256 } from './crypto.js'

const API = 'https://api.github.com'
const API_VERSION = '2026-03-10'
const decoder = new TextDecoder()

export class ConflictError extends Error {}
export class GitHubError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

/** Ruta de catalog.json e images/ dentro del repo, según CATALOG_PATH (p. ej. "public/catalog"). */
export const repoPaths = (env) => {
  const base = (env.CATALOG_PATH || 'public/catalog').replace(/\/+$/, '')
  return { base, json: `${base}/catalog.json`, images: `${base}/images/` }
}

export function createGitHub(env, { fetchImpl = (...args) => fetch(...args), now = () => Date.now() } = {}) {
  for (const key of ['GH_APP_CLIENT_ID', 'GH_APP_PRIVATE_KEY', 'GH_OWNER', 'GH_REPO', 'GH_BRANCH']) {
    if (!env[key]) throw new GitHubError(`Falta configurar ${key} en el Worker`, 500)
  }
  const repo = `/repos/${env.GH_OWNER}/${env.GH_REPO}`
  let token = null // { value, expires }

  async function call(path, { method = 'GET', body, auth } = {}) {
    const res = await fetchImpl(`${API}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': API_VERSION,
        'User-Agent': 'chloe-district-admin',
        Authorization: `Bearer ${auth ?? (await installationToken())}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      throw new GitHubError(`GitHub ${method} ${path} → ${res.status} ${detail.slice(0, 300)}`, res.status)
    }
    return res.status === 204 ? null : res.json()
  }

  async function appJwt() {
    const key = await importRsaPrivateKey(env.GH_APP_PRIVATE_KEY)
    const iat = Math.floor(now() / 1000) - 60 // 60 s en el pasado por desfase de reloj
    return signJwtRs256({ iat, exp: iat + 9 * 60, iss: env.GH_APP_CLIENT_ID }, key)
  }

  async function installationToken() {
    if (token && token.expires - 5 * 60 * 1000 > now()) return token.value
    const jwt = await appJwt()
    const installation = await call(`${repo}/installation`, { auth: jwt })
    const created = await call(`/app/installations/${installation.id}/access_tokens`, {
      method: 'POST',
      auth: jwt,
      body: { repositories: [env.GH_REPO], permissions: { contents: 'write' } },
    })
    token = { value: created.token, expires: Date.parse(created.expires_at) || now() + 50 * 60 * 1000 }
    return token.value
  }

  async function head() {
    const ref = await call(`${repo}/git/ref/heads/${encodeURIComponent(env.GH_BRANCH)}`)
    const commit = await call(`${repo}/git/commits/${ref.object.sha}`)
    return { headSha: ref.object.sha, treeSha: commit.tree.sha }
  }

  async function readCatalogAt(ref) {
    const { json } = repoPaths(env)
    const file = await call(`${repo}/contents/${json}?ref=${encodeURIComponent(ref)}`)
    if (file.encoding !== 'base64' || typeof file.content !== 'string') {
      throw new GitHubError('catalog.json no llegó en base64 (¿supera 1 MB?)', 502)
    }
    const bytes = Uint8Array.from(atob(file.content.replace(/\s+/g, '')), (c) => c.charCodeAt(0))
    return { sha: file.sha, text: decoder.decode(bytes) }
  }

  return {
    /** Catálogo vigente en la rama configurada, con el SHA de su blob (para detectar conflictos). */
    async getCatalog() {
      const { headSha } = await head()
      const file = await readCatalogAt(headSha)
      return { headSha, catalogSha: file.sha, data: JSON.parse(file.text) }
    },

    /**
     * Un solo commit con catalog.json, las fotos nuevas y el borrado de las huérfanas.
     * Falla con ConflictError si catalog.json cambió desde baseCatalogSha. Si la rama avanzó por
     * otros archivos (p. ej. código), el commit se rehace sobre la nueva punta.
     */
    async publish({ catalogText, referenced, images, baseCatalogSha, message }) {
      const paths = repoPaths(env)
      for (let attempt = 0; attempt < 2; attempt++) {
        const { headSha, treeSha } = await head()
        const current = await readCatalogAt(headSha)
        if (current.sha !== baseCatalogSha) {
          throw new ConflictError('El catálogo cambió en GitHub desde que abriste el panel')
        }

        const tree = await call(`${repo}/git/trees/${treeSha}?recursive=1`)
        const existing = new Set(
          tree.tree.filter((e) => e.type === 'blob' && e.path.startsWith(paths.images)).map((e) => e.path),
        )

        const missing = [...referenced].filter((p) => !existing.has(`${paths.base}/${p}`) && !images.has(p))
        if (missing.length) {
          throw new GitHubError(`Faltan fotos referenciadas por el catálogo: ${missing.slice(0, 5).join(', ')}`, 400)
        }

        const entries = [{ path: paths.json, mode: '100644', type: 'blob', content: catalogText }]
        for (const [relative, base64] of images) {
          const fullPath = `${paths.base}/${relative}`
          if (existing.has(fullPath) || !referenced.has(relative)) continue // mismo nombre = mismo contenido (hash)
          const blob = await call(`${repo}/git/blobs`, { method: 'POST', body: { content: base64, encoding: 'base64' } })
          entries.push({ path: fullPath, mode: '100644', type: 'blob', sha: blob.sha })
        }
        const orphans = [...existing].filter((p) => !referenced.has(p.slice(paths.base.length + 1)))
        for (const path of orphans) entries.push({ path, mode: '100644', type: 'blob', sha: null })

        const newTree = await call(`${repo}/git/trees`, { method: 'POST', body: { base_tree: treeSha, tree: entries } })
        const commit = await call(`${repo}/git/commits`, {
          method: 'POST',
          body: { message, tree: newTree.sha, parents: [headSha] },
        })
        try {
          await call(`${repo}/git/refs/heads/${encodeURIComponent(env.GH_BRANCH)}`, {
            method: 'PATCH',
            body: { sha: commit.sha, force: false },
          })
        } catch (error) {
          // 422: la rama avanzó entre la lectura y la escritura → se reintenta una vez desde la nueva punta.
          if (error instanceof GitHubError && error.status === 422 && attempt === 0) continue
          throw error
        }
        const written = await readCatalogAt(commit.sha)
        return {
          commitSha: commit.sha,
          commitUrl: commit.html_url ?? null,
          catalogSha: written.sha,
          added: entries.filter((e) => e.sha && e.path !== paths.json).length,
          deleted: orphans.length,
        }
      }
      throw new ConflictError('La rama cambió mientras se publicaba; inténtalo de nuevo')
    },
  }
}
