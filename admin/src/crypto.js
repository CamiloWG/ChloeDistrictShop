// Utilidades criptográficas sin dependencias (WebCrypto), comunes al Worker y a sus pruebas.

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? encoder.encode(input) : new Uint8Array(input)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function base64UrlDecode(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export const decodeJsonPart = (part) => JSON.parse(decoder.decode(base64UrlDecode(part)))

/* ───────── Claves PEM ─────────
 * GitHub entrega la clave de la app en PEM. WebCrypto solo importa claves privadas RSA en PKCS#8,
 * así que si llega en PKCS#1 ("BEGIN RSA PRIVATE KEY") se envuelve en la estructura PKCS#8.
 */
function derLength(length) {
  if (length < 0x80) return [length]
  const bytes = []
  while (length > 0) {
    bytes.unshift(length & 0xff)
    length >>= 8
  }
  return [0x80 | bytes.length, ...bytes]
}

function derNode(tag, content) {
  return new Uint8Array([tag, ...derLength(content.length), ...content])
}


// AlgorithmIdentifier de rsaEncryption (OID 1.2.840.113549.1.1.1) con parámetros NULL.
const RSA_ALGORITHM = new Uint8Array([0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00])

export function pemToPkcs8(pem) {
  const text = pem.replace(/\\n/g, '\n').trim() // tolera la clave pegada con "\n" literales
  const match = text.match(/-----BEGIN ((?:RSA )?PRIVATE KEY)-----([\s\S]+?)-----END \1-----/)
  if (!match) throw new Error('La clave privada no está en formato PEM')
  const der = Uint8Array.from(atob(match[2].replace(/\s+/g, '')), (c) => c.charCodeAt(0))
  if (match[1] === 'PRIVATE KEY') return der
  const version = new Uint8Array([0x02, 0x01, 0x00])
  const octet = derNode(0x04, der)
  return derNode(0x30, new Uint8Array([...version, ...RSA_ALGORITHM, ...octet]))
}

export async function importRsaPrivateKey(pem) {
  return crypto.subtle.importKey('pkcs8', pemToPkcs8(pem), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
}

export async function signJwtRs256(payload, privateKey, header = {}) {
  const head = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT', ...header }))
  const body = base64UrlEncode(JSON.stringify(payload))
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, encoder.encode(`${head}.${body}`))
  return `${head}.${body}.${base64UrlEncode(signature)}`
}
