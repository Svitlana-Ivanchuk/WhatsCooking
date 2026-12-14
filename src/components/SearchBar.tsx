import { Search, X } from 'lucide-react'
import { useMediaQuery } from '../hooks/useMediaQuery'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onClear: () => void
}

export function SearchBar({ value, onChange, onClear }: SearchBarProps) {
  // The full hint does not fit on narrow phones.
  const isNarrow = useMediaQuery('(max-width: 375px)')

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="relative w-full">
      <label htmlFor="recipe-search" className="sr-only">
        Search recipes by name
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-ink-soft"
        aria-hidden="true"
      />
      <input
        id="recipe-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={isNarrow ? 'e.g. pasta…' : 'Search recipes, e.g. pasta, curry, cake…'}
        autoComplete="off"
        spellCheck={false}
        className="h-14 w-full rounded-full border-0 bg-field pr-14 pl-14 text-base text-ink shadow-lg shadow-ink/5 ring-1 ring-ink/10 dark:shadow-black/30 dark:ring-line transition placeholder:text-ink-soft/70 focus:ring-2 focus:ring-paprika-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute top-1/2 right-3 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-soft transition hover:bg-cream-deep hover:text-ink dark:hover:bg-line"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      )}
    </form>
  )
}
