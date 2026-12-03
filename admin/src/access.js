// Verificación de la credencial de Cloudflare Access (SPEC §21.1).
// Doc: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
// Con static assets Cloudflare no entrega ctx.access al Worker, así que se verifica la firma de
// Cf-Access-Jwt-Assertion con las claves públicas del equipo y se comprueban iss, aud, exp y nbf.
import { base64UrlDecode, decodeJsonPart } from './crypto.js'

export class AuthError extends Error {
  constructor(message, status = 401) {
    super(message)
    this.status = status
  }
}

const CLOCK_SKEW = 60 // segundos
const JWKS_TTL = 10 * 60 * 1000
let jwksCache = { url: '', expires: 0, keys: [] }

async function getKeys(certsUrl, fetchImpl, force = false) {
  const now = Date.now()
  if (!force && jwksCache.url === certsUrl && jwksCache.expires > now) return jwksCache.keys
  const res = await fetchImpl(certsUrl)
  if (!res.ok) throw new AuthError(`No se pudieron obtener las claves de Access (HTTP ${res.status})`, 503)
  const { keys = [] } = await res.json()
  jwksCache = { url: certsUrl, expires: now + JWKS_TTL, keys }
  return keys
}

export function resetJwksCache() {
  jwksCache = { url: '', expires: 0, keys: [] }
}

/**
 * Devuelve { email, claims } si la credencial es válida; lanza AuthError si no.
 * @param {Request} request
 * @param {{ ACCESS_TEAM_DOMAIN: string, ACCESS_AUD: string, ALLOWED_EMAILS?: string }} env
 */
export async function verifyAccess(request, env, { fetchImpl = (...args) => fetch(...args), now = Date.now() } = {}) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) throw new AuthError('Falta configurar Access en el Worker', 500)
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  if (!token) throw new AuthError('Sin credencial de Access')

  const parts = token.split('.')
  if (parts.length !== 3) throw new AuthError('Credencial de Access mal formada')
  let header
  let claims
  try {
    header = decodeJsonPart(parts[0])
    claims = decodeJsonPart(parts[1])
  } catch {
    throw new AuthError('Credencial de Access ilegible')
  }
  if (header.alg !== 'RS256') throw new AuthError('Algoritmo de firma no permitido')

  const issuer = `https://${env.ACCESS_TEAM_DOMAIN}`
  const certsUrl = `${issuer}/cdn-cgi/access/certs`
  let jwk = (await getKeys(certsUrl, fetchImpl)).find((k) => k.kid === header.kid)
  // Las claves rotan: si el kid no está en caché, se vuelve a pedir una vez.
  if (!jwk) jwk = (await getKeys(certsUrl, fetchImpl, true)).find((k) => k.kid === header.kid)
  if (!jwk) throw new AuthError('Clave de firma desconocida')

  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlDecode(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  )
  if (!valid) throw new AuthError('Firma de Access inválida')

  const seconds = Math.floor(now / 1000)
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
  if (claims.iss !== issuer) throw new AuthError('Emisor de la credencial inválido')
  if (!audiences.includes(env.ACCESS_AUD)) throw new AuthError('La credencial no es de esta aplicación')
  if (typeof claims.exp !== 'number' || claims.exp < seconds - CLOCK_SKEW) throw new AuthError('Sesión vencida')
  if (typeof claims.nbf === 'number' && claims.nbf > seconds + CLOCK_SKEW) throw new AuthError('Credencial aún no válida')

  const email = String(claims.email ?? '').toLowerCase()
  if (!email) throw new AuthError('La credencial no trae correo', 403)

  // Defensa en profundidad: la lista de correos se repite en el Worker (secreto ALLOWED_EMAILS).
  const allowed = String(env.ALLOWED_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  if (allowed.length === 0) throw new AuthError('Falta configurar ALLOWED_EMAILS en el Worker', 500)
  if (!allowed.includes(email)) throw new AuthError('Este correo no tiene permiso para editar el catálogo', 403)

  return { email, claims }
}
