import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { Icon } from './Icon'
import styles from './SearchBox.module.css'

interface SearchBoxProps {
  autoFocus?: boolean
  onSubmitted?: () => void
  className?: string
}

/**
 * Búsqueda del header. En el inicio filtra en vivo (RF-03, estado en la URL — RF-06);
 * en otras páginas lleva al catálogo con la búsqueda aplicada.
 */
export function SearchBox({ autoFocus, onSubmitted, className = '' }: SearchBoxProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const onHome = location.pathname === '/'
  const urlValue = onHome ? (params.get('q') ?? '') : ''
  const [value, setValue] = useState(urlValue)
  const timer = useRef<number | undefined>(undefined)

  // Si la URL cambia desde fuera (p. ej. "Limpiar filtros"), el campo la sigue.
  const [lastUrlValue, setLastUrlValue] = useState(urlValue)
  if (urlValue !== lastUrlValue) {
    setLastUrlValue(urlValue)
    setValue(urlValue)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const commit = (next: string, scroll: boolean) => {
    const search = new URLSearchParams(onHome ? params : undefined)
    if (next.trim()) search.set('q', next.trim())
    else search.delete('q')
    if (onHome) {
      setParams(search, { replace: true, preventScrollReset: true })
      if (scroll) document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate({ pathname: '/', search: search.toString(), hash: 'catalogo' })
    }
  }

  return (
    <form
      role="search"
      className={`${styles.form} ${className}`}
      onSubmit={(e) => {
        e.preventDefault()
        window.clearTimeout(timer.current)
        commit(value, true)
        onSubmitted?.()
      }}
    >
      <Icon name="search" size={16} className={styles.icon} />
      <label className="visually-hidden" htmlFor="cd-search">
        Buscar prendas
      </label>
      <input
        id="cd-search"
        className={styles.input}
        type="search"
        placeholder="Buscar prendas, marcas…"
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => {
          const next = e.target.value
          setValue(next)
          if (onHome) {
            window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => commit(next, false), 250)
          }
        }}
      />
    </form>
  )
}
