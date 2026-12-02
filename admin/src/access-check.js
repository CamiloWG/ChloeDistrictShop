// PRUEBA DE VALIDACIÓN (opción B, panel web). No es código de producción.
// Lee la credencial que Cloudflare Access agrega a cada petición autenticada
// (cabecera Cf-Access-Jwt-Assertion) y la DECODIFICA para mostrar a quién pertenece.
// La verificación de la firma con las claves públicas del equipo de Access
// (https://<equipo>.cloudflareaccess.com/cdn-cgi/access/certs) se implementa en el desarrollo real.
export function describeAccess(request) {
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion')
  const cookie = /(?:^|;\s*)CF_Authorization=/.test(request.headers.get('Cookie') ?? '')

  let claims = null
  if (jwt) {
    try {
      const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const data = JSON.parse(atob(part + '='.repeat((4 - (part.length % 4)) % 4)))
      claims = {
        email: data.email ?? null,
        aud: data.aud ?? null,
        iss: data.iss ?? null,
        expira: data.exp ? new Date(data.exp * 1000).toISOString() : null,
      }
    } catch {
      claims = 'No se pudo decodificar la credencial'
    }
  }

  return { cabeceraAccessPresente: Boolean(jwt), cookieAccessPresente: cookie, claims }
}
