import { useId, useState } from 'react'
import { storeSchema } from '../catalog/schema'
import { GENERAL_MESSAGE, whatsappUrl } from '../catalog/whatsapp'
import { Icon } from '../components/Icon'
import styles from './admin.module.css'
import { updateStoreSettings, useAdmin } from './store'

/** Ajustes de tienda (SPEC §6.3): WhatsApp, Instagram, anuncios y agotados. */
export function SettingsPanel() {
  const { draft } = useAdmin()
  const uid = useId()
  const [errors, setErrors] = useState<Record<string, string>>({})
  if (!draft) return null
  const store = draft.store

  const validate = (key: 'whatsapp' | 'instagram', value: string | null) => {
    const result = storeSchema.shape[key].safeParse(value)
    setErrors((e) => ({ ...e, [key]: result.success ? '' : result.error.issues[0].message }))
    return result.success
  }

  const wa = whatsappUrl(store.whatsapp, GENERAL_MESSAGE)

  return (
    <div className={styles.settings}>
      <section className={styles.card} aria-labelledby={`${uid}-contact`}>
        <h2 id={`${uid}-contact`} className={styles.cardTitle}>
          Contacto
        </h2>
        <div className={styles.fields}>
          <label className={styles.field}>
            <span>WhatsApp de pedidos</span>
            <input
              className={styles.input}
              inputMode="numeric"
              placeholder="57XXXXXXXXXX"
              key={store.whatsapp ?? ''}
              defaultValue={store.whatsapp ?? ''}
              aria-invalid={!!errors.whatsapp || undefined}
              onBlur={(e) => {
                const value = e.target.value.replace(/\D/g, '') || null
                e.target.value = value ?? ''
                if (validate('whatsapp', value)) updateStoreSettings({ whatsapp: value })
              }}
            />
            {errors.whatsapp ? (
              <span className={styles.error}>{errors.whatsapp}</span>
            ) : (
              <small>Indicativo del país + número, solo dígitos. Sin número, el sitio oculta los botones de WhatsApp.</small>
            )}
            {wa && (
              <a className="btn btn--link" href={wa} target="_blank" rel="noopener noreferrer" style={{ justifySelf: 'start', marginTop: 4 }}>
                Probar enlace
              </a>
            )}
          </label>
          <label className={styles.field}>
            <span>Instagram</span>
            <input
              className={styles.input}
              placeholder="usuario (sin @)"
              key={store.instagram ?? ''}
              defaultValue={store.instagram ?? ''}
              aria-invalid={!!errors.instagram || undefined}
              onBlur={(e) => {
                const value = e.target.value.trim().replace(/^@/, '') || null
                e.target.value = value ?? ''
                if (validate('instagram', value)) updateStoreSettings({ instagram: value })
              }}
            />
            {errors.instagram ? <span className={styles.error}>{errors.instagram}</span> : <small>Aparece en el pie de página.</small>}
          </label>
        </div>
      </section>

      <section className={styles.card} aria-labelledby={`${uid}-ann`}>
        <h2 id={`${uid}-ann`} className={styles.cardTitle}>
          Barra de anuncios ({store.announcements.length}/5)
        </h2>
        <p className={styles.hint} style={{ marginBottom: 12 }}>
          Textos cortos (máx. 60 caracteres) que se desplazan en la franja negra superior. Sin textos, la barra no se muestra.
        </p>
        {store.announcements.map((text, i) => (
          <div key={`${i}-${text}`} className={styles.colorRow}>
            <input
              className={styles.input}
              style={{ flex: 1 }}
              defaultValue={text}
              maxLength={60}
              aria-label={`Anuncio ${i + 1}`}
              onBlur={(e) => {
                const value = e.target.value.trim()
                const next = [...store.announcements]
                if (value) next[i] = value
                else next.splice(i, 1)
                updateStoreSettings({ announcements: next })
              }}
            />
            <button
              type="button"
              className={styles.iconBtn}
              data-danger
              aria-label={`Quitar anuncio ${i + 1}`}
              onClick={() => updateStoreSettings({ announcements: store.announcements.filter((_, n) => n !== i) })}
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn--outline btn--sm"
          disabled={store.announcements.length >= 5}
          onClick={() => updateStoreSettings({ announcements: [...store.announcements, 'Nuevo anuncio'] })}
        >
          <Icon name="plus" /> Agregar anuncio
        </button>
      </section>

      <section className={styles.card} aria-labelledby={`${uid}-cat`}>
        <h2 id={`${uid}-cat`} className={styles.cardTitle}>
          Catálogo
        </h2>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={store.showSoldOut}
            onChange={(e) => updateStoreSettings({ showSoldOut: e.target.checked })}
          />
          Mostrar productos agotados (al final de la lista, con la etiqueta “Agotado”)
        </label>
      </section>
    </div>
  )
}
