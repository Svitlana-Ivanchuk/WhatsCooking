import { useCallback, useEffect, useState } from 'react'
import { applyTheme, parseTheme, readTheme, THEME_STORAGE_KEY, writeTheme, type Theme } from './theme'

/** The current theme and a setter that applies it to the page and remembers it. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>(readTheme)

  // The inline script in index.html has already applied the stored theme; this keeps the page in step with state.
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Keep several open tabs in sync.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === THEME_STORAGE_KEY) {
        setThemeState(parseTheme(event.newValue))
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const setTheme = useCallback((next: Theme) => {
    writeTheme(next)
    setThemeState(next)
  }, [])

  return [theme, setTheme]
}
