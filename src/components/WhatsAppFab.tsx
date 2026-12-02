import { Icon } from './Icon'
import styles from './WhatsAppFab.module.css'

/** Botón flotante de WhatsApp, solo en móvil y solo si la tienda configuró su número (SPEC §8.6). */
export function WhatsAppFab({ href }: { href: string | null }) {
  if (!href) return null
  return (
    <a className={styles.fab} href={href} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
      <Icon name="whatsapp" size={26} />
    </a>
  )
}
