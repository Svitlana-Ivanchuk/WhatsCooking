import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getPageItems } from './paging'

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const arrowClass =
  'inline-flex h-10 items-center gap-1 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-ink/10 bg-surface transition hover:bg-cream-deep disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface dark:ring-line'

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-2">
      <button
        type="button"
        className={arrowClass}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </button>

      <ul className="hidden items-center gap-1.5 sm:flex">
        {getPageItems(page, totalPages).map((item) =>
          typeof item === 'number' ? (
            <li key={item}>
              <button
                type="button"
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                className={`grid size-10 place-items-center rounded-full text-sm font-semibold tabular-nums transition ${
                  item === page
                    ? 'bg-ink text-cream shadow-sm'
                    : 'text-ink hover:bg-surface hover:ring-1 hover:ring-ink/10 dark:hover:ring-line'
                }`}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} aria-hidden="true" className="px-1 text-ink-soft">
              …
            </li>
          ),
        )}
      </ul>

      <p className="px-3 text-sm font-medium text-ink-soft tabular-nums sm:hidden">
        Page {page} of {totalPages}
      </p>

      <button
        type="button"
        className={arrowClass}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </nav>
  )
}
