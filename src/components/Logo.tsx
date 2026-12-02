import styles from './Logo.module.css'

/**
 * Logo Chloe District (SPEC §8.4). Texto vivo con las fuentes empaquetadas;
 * los SVG con trazos para favicon e imágenes salen de scripts/build-brand-assets.mjs.
 */
interface LogoProps {
  variant?: 'horizontal' | 'stacked' | 'monogram'
  /** `dark`: para fondos tinta (texto hueso y "DISTRICT" en latón). */
  tone?: 'light' | 'dark'
  className?: string
}

export function Logo({ variant = 'horizontal', tone = 'light', className = '' }: LogoProps) {
  const cls = [styles.logo, styles[variant], tone === 'dark' ? styles.dark : '', className].join(' ')

  if (variant === 'monogram') {
    return (
      <span className={cls} role="img" aria-label="Chloe District">
        <span aria-hidden="true">CD</span>
      </span>
    )
  }

  if (variant === 'stacked') {
    return (
      <span className={cls} role="img" aria-label="Chloe District">
        <span className={styles.chloe} aria-hidden="true">
          Chloe
        </span>
        <span className={styles.spread} aria-hidden="true">
          {'DISTRICT'.split('').map((letter, i) => (
            <span key={i}>{letter}</span>
          ))}
        </span>
      </span>
    )
  }

  return (
    <span className={cls} role="img" aria-label="Chloe District">
      <span className={styles.chloe} aria-hidden="true">
        Chloe
      </span>
      <span className={styles.rule} aria-hidden="true" />
      <span className={styles.district} aria-hidden="true">
        District
      </span>
    </span>
  )
}
