// PRUEBA DE VALIDACIÓN (opción B, variante Worker). No es código de producción.
// - Los archivos de ./static los sirve directamente la capa de assets de Workers.
// - /api/* pasa primero por este código (assets.run_worker_first en wrangler.jsonc).
import { describeAccess } from './access-check.js'

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (url.pathname === '/api/whoami') {
      if (request.method !== 'GET') {
        return new Response('Método no permitido', { status: 405, headers: { Allow: 'GET' } })
      }
      // Según la doc, con static assets Cloudflare no pasa ctx.access al Worker;
      // se reporta igual para confirmarlo en la prueba.
      let ctxAccessEmail = null
      try {
        ctxAccessEmail = ctx?.access ? ((await ctx.access.getIdentity())?.email ?? null) : null
      } catch {
        ctxAccessEmail = null
      }
      return Response.json(
        {
          ...describeAccess(request),
          ctxAccessDisponible: Boolean(ctx?.access),
          ctxAccessEmail,
          nota: 'Prueba de validación (Worker). La firma se verifica en el desarrollo real.',
        },
        { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
      )
    }

    if (url.pathname.startsWith('/api/')) {
      return Response.json({ error: 'Ruta de API inexistente' }, { status: 404 })
    }

    return env.ASSETS.fetch(request)
  },
}
