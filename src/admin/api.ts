import { catalogSchema, type Catalog } from '../catalog/schema'

/** true en el build del panel web (npm run build:admin), false en local (npm run admin). SPEC §21. */
export const WEB_ADMIN = import.meta.env.MODE === 'admin'

export class ApiError extends Error {
  status: number
  conflict: boolean
  constructor(message: string, status: number, conflict = false) {
    super(message)
    this.status = status
    this.conflict = conflict
  }
}

const SESSION_LOST =
  'Tu sesión de Cloudflare Access venció o se perdió la conexión. Recarga la página para volver a entrar (tu borrador queda guardado).'

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    // redirect: 'manual' → si la sesión de Access venció, Access responde con una redirección al login.
    res = await fetch(path, { credentials: 'same-origin', redirect: 'manual', ...init })
  } catch {
    throw new ApiError(SESSION_LOST, 0)
  }
  if (res.type === 'opaqueredirect' || res.status === 0) throw new ApiError(SESSION_LOST, 0)
  const data = (await res.json().catch(() => null)) as { error?: string; conflict?: boolean } | null
  if (!res.ok) throw new ApiError(data?.error ?? `Error HTTP ${res.status}`, res.status, Boolean(data?.conflict))
  return data as T
}

export interface RemoteState {
  catalogSha: string
  headSha: string
  branch: string
}

export function getSession() {
  return request<{ email: string; branch: string }>('/api/session')
}

export async function getRemoteCatalog(): Promise<{ catalog: Catalog; remote: RemoteState }> {
  const data = await request<{ catalog: unknown; catalogSha: string; headSha: string; branch: string }>('/api/catalog')
  return {
    catalog: catalogSchema.parse(data.catalog),
    remote: { catalogSha: data.catalogSha, headSha: data.headSha, branch: data.branch },
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

export interface PublishResult {
  commitSha: string
  commitUrl: string | null
  catalogSha: string
  added: number
  deleted: number
  branch: string
  catalog: Catalog
}

export async function publishCatalog(input: {
  catalog: Catalog
  images: Map<string, Blob>
  baseCatalogSha: string
  summary: string
}): Promise<PublishResult> {
  const images = await Promise.all([...input.images].map(async ([path, blob]) => ({ path, base64: await blobToBase64(blob) })))
  const result = await request<PublishResult>('/api/publish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ catalog: input.catalog, baseCatalogSha: input.baseCatalogSha, summary: input.summary, images }),
  })
  return { ...result, catalog: catalogSchema.parse(result.catalog) }
}
