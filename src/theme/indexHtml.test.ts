import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'
import { THEME_STORAGE_KEY } from './theme'

// The inline script in index.html applies the saved theme before React loads.
// It cannot import theme.ts, so this test keeps the two copies in sync.
const inlineScript = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? ''

describe('index.html theme script', () => {
  it('reads the same storage key and value as theme.ts', () => {
    expect(inlineScript).toContain(`localStorage.getItem('${THEME_STORAGE_KEY}') === 'dark'`)
    expect(inlineScript).toContain("dataset.theme = 'dark'")
  })

  it('runs before the app bundle', () => {
    expect(html.indexOf(inlineScript)).toBeLessThan(html.indexOf('src="/src/main.tsx"'))
  })
})
