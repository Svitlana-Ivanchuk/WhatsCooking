/**
 * Cards per page, matched to the columns of RecipeGrid so that full pages have full rows:
 * 1 or 2 columns show 4 cards, 3 columns show 6, 4 columns show 8.
 */
export const PAGE_SIZE = 4
export const THREE_COLUMN_PAGE_SIZE = 6
export const FOUR_COLUMN_PAGE_SIZE = 8

/** The same limits as Tailwind's lg and xl, so columns and cards change together. */
export const THREE_COLUMN_QUERY = '(min-width: 64rem)'
export const FOUR_COLUMN_QUERY = '(min-width: 80rem)'

export function getTotalPages(itemCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(itemCount / pageSize))
}

/** Reads `?page=` and clamps it to [1, totalPages]. Invalid values become 1. */
export function clampPage(raw: string | null, totalPages: number): number {
  const parsed = Number.parseInt(raw ?? '', 10)
  if (!Number.isFinite(parsed) || parsed < 1) return 1
  return Math.min(parsed, totalPages)
}

export type PageItem = number | 'gap-start' | 'gap-end'

/** Page numbers to show, with gaps for long ranges: 1 … 4 5 6 … 12. */
export function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const items: PageItem[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) items.push('gap-start')
  for (let page = start; page <= end; page += 1) items.push(page)
  if (end < total - 1) items.push('gap-end')
  items.push(total)
  return items
}
