export const PAGE_SIZE = 8

/** The 3-column grid (Tailwind lg up to xl) shows 6 cards: two full rows of 3. */
export const THREE_COLUMN_PAGE_SIZE = 6
export const THREE_COLUMN_QUERY = '(min-width: 64rem) and (max-width: 79.99rem)'

export function getTotalPages(itemCount: number, pageSize = PAGE_SIZE): number {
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
