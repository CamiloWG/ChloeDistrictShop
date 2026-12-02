import { useState, type InputHTMLAttributes } from 'react'
import { canonicalBrand, parsePrice } from './adminUtils'

const thousands = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

type BaseProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'defaultValue'>

/** Campo de precio en COP: muestra "189.000" y entrega 189000 (o null si está vacío). */
export function PriceInput({
  value,
  onCommit,
  ...rest
}: BaseProps & { value: number | null; onCommit: (value: number | null) => void }) {
  const format = (v: number | null) => (v == null ? '' : thousands.format(v))
  const [text, setText] = useState(format(value))
  const [last, setLast] = useState(value)
  if (value !== last) {
    setLast(value)
    setText(format(value))
  }
  const commit = () => {
    const parsed = parsePrice(text)
    setText(format(parsed))
    if (parsed !== value) onCommit(parsed)
  }
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={text}
      onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}

/** `existing` debe ser la lista de marcas de los OTROS productos (ver otherBrands). */
export function BrandInput({
  value,
  existing,
  onCommit,
  ...rest
}: BaseProps & { value: string | null; existing: string[]; onCommit: (value: string | null) => void }) {
  const [text, setText] = useState(value ?? '')
  const [last, setLast] = useState(value)
  if (value !== last) {
    setLast(value)
    setText(value ?? '')
  }
  const commit = () => {
    const next = canonicalBrand(text, existing)
    setText(next ?? '')
    if (next !== value) onCommit(next)
  }
  return (
    <input
      {...rest}
      type="text"
      list="cd-brands"
      maxLength={40}
      autoComplete="off"
      placeholder={rest.placeholder ?? 'Sin marca'}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}
