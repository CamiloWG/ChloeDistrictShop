// PRUEBA DE VALIDACIÓN (opción B, panel web). No es código de producción.
// Confirma tres cosas: (1) que Pages Functions corre desde la carpeta admin/,
// (2) que Cloudflare Access protege también la función y (3) que Access le entrega
// su credencial en la cabecera Cf-Access-Jwt-Assertion.
// Solo DECODIFICA la credencial para mostrar a quién pertenece; la verificación de la firma
// (con las claves públicas del equipo de Access) se implementa en el desarrollo real.
export async function onRequestGet({ request }) {
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion')
  const cookie = /(?:^|;\s*)CF_Authorization=/.test(request.headers.get('Cookie') ?? '')

  let claims = null
  if (jwt) {
    try {
      const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const padded = part + '='.repeat((4 - (part.length % 4)) % 4)
      const data = JSON.parse(atob(padded))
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

  return Response.json(
    {
      cabeceraAccessPresente: Boolean(jwt),
      cookieAccessPresente: cookie,
      claims,
      nota: 'Prueba de validación. La firma se verifica en el desarrollo real.',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )

  // Prueba admin
}
