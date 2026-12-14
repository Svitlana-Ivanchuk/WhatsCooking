export type Theme = 'light' | 'dark'

/** Also read by the inline script in index.html; keep both in sync (indexHtml.test.ts checks it). */
export const THEME_STORAGE_KEY = 'whats-cooking:theme'

/** Browser UI color per theme: the page background. */
const THEME_COLORS: Record<Theme, string> = { light: '#fbf7f1', dark: '#202522' }

/** Only the exact value "dark" selects the dark theme; anything else is the default light theme. */
export function parseTheme(raw: string | null): Theme {
  return raw === 'dark' ? 'dark' : 'light'
}

export function readTheme(): Theme {
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    // localStorage can throw when storage is disabled.
    return 'light'
  }
}

export function writeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage is full or disabled: the theme still applies for this session.
  }
}

/** Light is the page without the attribute, so it stays exactly as before themes existed. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  if (theme === 'dark') root.dataset.theme = 'dark'
  else delete root.dataset.theme

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
}
