import styles from './AnnouncementBar.module.css'

/** Barra superior con desplazamiento suave; textos editables desde el admin (SPEC §8.5). */
export function AnnouncementBar({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null
  // Se repite el contenido hasta llenar el ancho y se duplica para el bucle continuo.
  const run = Array.from({ length: Math.max(1, Math.ceil(6 / messages.length)) }, () => messages).flat()
  const group = (key: string) => (
    <ul key={key} className={styles.group} role="list">
      {run.map((m, i) => (
        <li key={i}>
          <span>{m}</span>
          <span className={styles.sep}>✦</span>
        </li>
      ))}
    </ul>
  )
  return (
    <div className={styles.bar}>
      <p className="visually-hidden">{messages.join('. ')}</p>
      <div className={styles.track} aria-hidden="true">
        {group('a')}
        {group('b')}
      </div>
    </div>
  )
}
