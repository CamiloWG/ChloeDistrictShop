import { useCallback, useSyncExternalStore } from 'react'

/**
 * Favoritos guardados en el dispositivo del visitante (SPEC RF-09).
 * Si localStorage no está disponible (modo privado, bloqueado…), funcionan en memoria.
 */
const KEY = 'cd:favoritos'
const listeners = new Set<() => void>()
let memory: string[] = read()

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function write(next: string[]) {
  memory = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* sin almacenamiento: seguimos en memoria */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      memory = read()
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, () => memory, () => memory)
  const toggle = useCallback((id: string) => {
    write(memory.includes(id) ? memory.filter((x) => x !== id) : [...memory, id])
  }, [])
  const has = useCallback((id: string) => ids.includes(id), [ids])
  return { ids, has, toggle }
}
