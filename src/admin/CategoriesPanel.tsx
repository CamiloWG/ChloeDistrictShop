import { useState } from 'react'
import { sortedCategories } from '../catalog/filters'
import { Icon } from '../components/Icon'
import styles from './admin.module.css'
import { deleteCategory, moveCategory, saveCategory, useAdmin } from './store'
import { useToast } from './toastContext'

export function CategoriesPanel() {
  const { draft } = useAdmin()
  const toast = useToast()
  const [newName, setNewName] = useState('')
  if (!draft) return null
  const categories = sortedCategories(draft.categories)
  const count = (id: string) => draft.products.filter((p) => p.categoryId === id).length

  const add = () => {
    const name = newName.trim()
    if (!name) return
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      toast('Ya existe una categoría con ese nombre')
      return
    }
    saveCategory({ id: 'nueva', name, order: 0 }, null)
    setNewName('')
    toast(`Categoría "${name}" agregada`)
  }

  return (
    <div className={styles.list}>
      <p className={styles.hint}>
        El orden define cómo aparecen los chips y el mosaico del inicio. Solo se puede eliminar una categoría vacía.
        Las categorías sin productos visibles no se muestran al público.
      </p>
      {categories.map((c, i) => (
        <div key={`${c.id}-${c.name}`} className={styles.listRow}>
          <input
            className={styles.input}
            defaultValue={c.name}
            maxLength={40}
            aria-label={`Nombre de la categoría ${c.name}`}
            onBlur={(e) => {
              const name = e.target.value.trim()
              if (!name) {
                e.target.value = c.name
                return
              }
              if (name !== c.name) saveCategory({ ...c, name }, c.id)
            }}
          />
          <small>
            {count(c.id)} producto{count(c.id) === 1 ? '' : 's'}
          </small>
          <button type="button" className={styles.iconBtn} disabled={i === 0} onClick={() => moveCategory(c.id, -1)} aria-label={`Subir ${c.name}`}>
            <Icon name="arrow-up" size={16} />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            disabled={i === categories.length - 1}
            onClick={() => moveCategory(c.id, 1)}
            aria-label={`Bajar ${c.name}`}
          >
            <Icon name="arrow-down" size={16} />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            data-danger
            disabled={count(c.id) > 0}
            title={count(c.id) > 0 ? 'Mueve o elimina sus productos primero' : 'Eliminar'}
            aria-label={`Eliminar ${c.name}`}
            onClick={() => {
              if (window.confirm(`¿Eliminar la categoría "${c.name}"?`) && deleteCategory(c.id)) toast('Categoría eliminada')
            }}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      ))}
      <form
        className={styles.listRow}
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          className={styles.input}
          placeholder="Nueva categoría"
          maxLength={40}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          aria-label="Nombre de la nueva categoría"
        />
        <button type="submit" className="btn btn--secondary btn--sm" disabled={!newName.trim()}>
          <Icon name="plus" /> Agregar
        </button>
      </form>
    </div>
  )
}
