import { describe, expect, it } from 'vitest'
import { FOUR_COLUMN_PAGE_SIZE, PAGE_SIZE, THREE_COLUMN_PAGE_SIZE, clampPage, getTotalPages } from './paging'

describe('getTotalPages', () => {
  it('splits 25 recipes into 7, 5 and 4 pages', () => {
    expect(getTotalPages(25, PAGE_SIZE)).toBe(7)
    expect(getTotalPages(25, THREE_COLUMN_PAGE_SIZE)).toBe(5)
    expect(getTotalPages(25, FOUR_COLUMN_PAGE_SIZE)).toBe(4)
  })

  it('adds no empty page when the last page is full, and has one page for no recipes', () => {
    expect(getTotalPages(24, PAGE_SIZE)).toBe(6)
    expect(getTotalPages(0, PAGE_SIZE)).toBe(1)
  })
})

describe('clampPage', () => {
  it('reads a valid page', () => {
    expect(clampPage('3', 7)).toBe(3)
  })

  it.each([null, '', 'abc', '0', '-2'])('turns %j into page 1', (raw) => {
    expect(clampPage(raw, 7)).toBe(1)
  })

  it('turns a page that is too high into the last page', () => {
    expect(clampPage('7', 4)).toBe(4)
  })
})
