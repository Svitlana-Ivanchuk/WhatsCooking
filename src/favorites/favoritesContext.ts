import { createContext, useContext } from 'react'

export const FAVORITES_STORAGE_KEY = 'whats-cooking:favorites'

export interface FavoritesContextValue {
  isFavorite: (id: string) => boolean
  toggleFavorite: (id: string) => void
  count: number
  /** Oldest first: the order in which they were added. */
  favoriteIds: string[]
}

export const FavoritesContext = createContext<FavoritesContextValue | null>(null)

export function useFavorites(): FavoritesContextValue {
  const value = useContext(FavoritesContext)
  if (!value) {
    throw new Error('useFavorites must be used inside <FavoritesProvider>')
  }
  return value
}

/** Parses the stored value. Anything that is not an array of strings becomes an empty list. */
export function parseFavorites(raw: string | null): Set<string> {
  if (!raw) return new Set()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((item): item is string => typeof item === 'string'))
  } catch {
    return new Set()
  }
}

export function readFavorites(): Set<string> {
  try {
    return parseFavorites(window.localStorage.getItem(FAVORITES_STORAGE_KEY))
  } catch {
    // localStorage can throw when storage is disabled.
    return new Set()
  }
}

export function writeFavorites(ids: Set<string>): void {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...ids]))
  } catch {
    // Storage is full or disabled: favorites still work for this session.
  }
}
