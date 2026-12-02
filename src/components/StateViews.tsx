import type { ReactNode } from 'react'
import { Icon } from './Icon'
import styles from './StateViews.module.css'

/** Esqueleto de la grilla mientras carga el catálogo (SPEC §8.6). */
export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={styles.grid} aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Cargando catálogo…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.card}>
          <div className={`${styles.block} ${styles.media}`} />
          <div className={`${styles.block} ${styles.line}`} style={{ width: '40%' }} />
          <div className={`${styles.block} ${styles.line}`} style={{ width: '80%' }} />
          <div className={`${styles.block} ${styles.line}`} style={{ width: '30%' }} />
        </div>
      ))}
    </div>
  )
}

interface MessageProps {
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  tone?: 'empty' | 'error'
}

export function MessageState({ title, children, action, tone = 'empty' }: MessageProps) {
  return (
    <div className={styles.message} role={tone === 'error' ? 'alert' : 'status'}>
      <span className={styles.mark} aria-hidden="true">
        {tone === 'error' ? <Icon name="alert" size={28} /> : 'CD'}
      </span>
      <h2 className={styles.title}>{title}</h2>
      {children && <p className={styles.text}>{children}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}
