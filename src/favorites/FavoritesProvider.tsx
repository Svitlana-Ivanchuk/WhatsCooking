import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  FAVORITES_STORAGE_KEY,
  FavoritesContext,
  parseFavorites,
  readFavorites,
  writeFavorites,
  type FavoritesContextValue,
} from './favoritesContext'

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(readFavorites)

  useEffect(() => {
    writeFavorites(ids)
  }, [ids])

  // Keep several open tabs in sync.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === FAVORITES_STORAGE_KEY) {
        setIds(parseFavorites(event.newValue))
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const value = useMemo<FavoritesContextValue>(
    () => ({ isFavorite: (id) => ids.has(id), toggleFavorite, count: ids.size, favoriteIds: [...ids] }),
    [ids, toggleFavorite],
  )

  return <FavoritesContext value={value}>{children}</FavoritesContext>
}
