import { Link } from 'react-router'
import { MessageState } from '../components/StateViews'

/** 404 (SPEC §8.5). También responde a /admin en producción (RF-14). */
export function NotFoundPage({ title = 'Esta página no existe' }: { title?: string }) {
  return (
    <>
      <title>No encontrado — Chloe District</title>
      <meta name="robots" content="noindex" />
      <MessageState
        title={title}
        action={
          <Link to="/" className="btn btn--secondary">
            Ir al catálogo
          </Link>
        }
      >
        Puede que el enlace esté mal escrito o que la prenda ya no esté en el catálogo.
      </MessageState>
    </>
  )
}
