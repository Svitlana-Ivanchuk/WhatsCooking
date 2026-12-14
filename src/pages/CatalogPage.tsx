import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getCachedMeals, searchMeals } from '../api/mealdb'
import { Hero } from '../components/Hero'
import { Pagination } from '../components/Pagination'
import {
  PAGE_SIZE,
  THREE_COLUMN_PAGE_SIZE,
  THREE_COLUMN_QUERY,
  clampPage,
  getTotalPages,
} from '../components/paging'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeGrid } from '../components/RecipeGrid'
import { SearchBar } from '../components/SearchBar'
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates'
import { useAsync } from '../hooks/useAsync'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMediaQuery } from '../hooks/useMediaQuery'

export function CatalogPage() {
  useDocumentTitle()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()

  // The input has its own state; the URL follows it after a short pause.
  const [term, setTerm] = useState(query)
  const debouncedTerm = useDebouncedValue(term, 400)

  // The URL changed from outside (Back/Forward, a link): show that query in the input.
  // A query equal to the debounced term is the one this component wrote. React Router
  // applies URL changes in a transition, so the user may have typed more since then;
  // that newer text must not be replaced.
  const [previousQuery, setPreviousQuery] = useState(query)
  if (query !== previousQuery) {
    setPreviousQuery(query)
    if (query !== term.trim() && query !== debouncedTerm.trim()) setTerm(query)
  }

  const setQuery = useCallback(
    (next: string) => {
      setSearchParams(
        (previous) => {
          const params = new URLSearchParams(previous)
          if (next) params.set('q', next)
          else params.delete('q')
          params.delete('page') // a new search starts on page 1
          return params
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    // Wait until typing has stopped, and skip when the URL already matches.
    if (debouncedTerm !== term) return
    const next = debouncedTerm.trim()
    if (next !== query) setQuery(next)
  }, [debouncedTerm, term, query, setQuery])

  const clearSearch = useCallback(() => {
    setTerm('')
    setQuery('')
  }, [setQuery])

  const { state, retry } = useAsync(
    `search:${query}`,
    (signal) => searchMeals(query, signal),
    getCachedMeals(query),
  )

  const resultsRef = useRef<HTMLElement>(null)
  const pageSize = useMediaQuery(THREE_COLUMN_QUERY) ? THREE_COLUMN_PAGE_SIZE : PAGE_SIZE
  const meals = state.status === 'success' ? state.data : []
  const totalPages = getTotalPages(meals.length, pageSize)
  const page = clampPage(searchParams.get('page'), totalPages)
  const visibleMeals = meals.slice((page - 1) * pageSize, page * pageSize)

  const goToPage = (next: number) => {
    setSearchParams((previous) => {
      const params = new URLSearchParams(previous)
      if (next <= 1) params.delete('page')
      else params.set('page', String(next))
      return params
    })
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <>
      <Hero>
        <SearchBar value={term} onChange={setTerm} onClear={clearSearch} />
      </Hero>

      <section
        ref={resultsRef}
        aria-labelledby="results-heading"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-20 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="results-heading" className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            {query ? <>Results for “{query}”</> : 'Popular recipes'}
          </h2>
          {state.status === 'success' && meals.length > 0 && (
            <p className="text-sm text-ink-soft" aria-live="polite">
              {meals.length} {meals.length === 1 ? 'recipe' : 'recipes'}
              {totalPages > 1 && ` · page ${page} of ${totalPages}`}
            </p>
          )}
        </div>

        {state.status === 'loading' && <LoadingState count={pageSize} />}
        {state.status === 'error' && <ErrorState onRetry={retry} />}
        {state.status === 'success' && meals.length === 0 && (
          <EmptyState query={query} onClear={clearSearch} />
        )}
        {state.status === 'success' && meals.length > 0 && (
          <>
            <RecipeGrid>
              {visibleMeals.map((meal) => (
                <li key={meal.id} className="flex">
                  <RecipeCard meal={meal} />
                </li>
              ))}
            </RecipeGrid>
            <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
          </>
        )}
      </section>
    </>
  )
}
