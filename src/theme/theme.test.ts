import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyTheme, parseTheme, readTheme, THEME_STORAGE_KEY, writeTheme } from './theme'

beforeEach(() => {
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = '#fbf7f1'
  document.head.append(meta)
})

afterEach(() => {
  delete document.documentElement.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.remove()
})

describe('parseTheme', () => {
  it('selects dark only for the exact value "dark"', () => {
    expect(parseTheme('dark')).toBe('dark')
    expect(parseTheme('light')).toBe('light')
    expect(parseTheme(null)).toBe('light')
    expect(parseTheme('DARK')).toBe('light')
    expect(parseTheme('{"theme":"dark"}')).toBe('light')
  })
})

describe('readTheme / writeTheme', () => {
  it('defaults to light when nothing is saved', () => {
    expect(readTheme()).toBe('light')
  })

  it('reads back the saved theme', () => {
    writeTheme('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(readTheme()).toBe('dark')

    writeTheme('light')
    expect(readTheme()).toBe('light')
  })
})

describe('applyTheme', () => {
  it('sets data-theme and the browser color for dark, and removes them for light', () => {
    const meta = document.querySelector('meta[name="theme-color"]')

    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta).toHaveAttribute('content', '#202522')

    applyTheme('light')
    expect(document.documentElement).not.toHaveAttribute('data-theme')
    expect(meta).toHaveAttribute('content', '#fbf7f1')
  })
})
