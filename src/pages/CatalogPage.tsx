import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { getCachedMeals, searchMeals } from '../api/mealdb'
import { Hero } from '../components/Hero'
import { Pagination } from '../components/Pagination'
import {
  FOUR_COLUMN_PAGE_SIZE,
  FOUR_COLUMN_QUERY,
  PAGE_SIZE,
  THREE_COLUMN_PAGE_SIZE,
  THREE_COLUMN_QUERY,
  clampPage,
  getTotalPages,
} from '../components/paging'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeGrid } from '../components/RecipeGrid'
import { RecipeModal } from '../components/RecipeModal'
import { SearchBar } from '../components/SearchBar'
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates'
import { useAsync } from '../hooks/useAsync'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMediaQuery } from '../hooks/useMediaQuery'
import type { Meal } from '../types/meal'

/** History state of a catalog entry that the user left through "Open recipe page". */
interface CatalogState {
  recipeId?: string
}

export function CatalogPage() {
  useDocumentTitle()
  const location = useLocation()
  const navigate = useNavigate()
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

  // The recipe shown in the modal. The URL does not change, so the catalog stays where it is.
  // `opener` is the card button that opened it: focus goes back there on close.
  const [selected, setSelected] = useState<{ meal: Meal; opener: HTMLElement } | null>(null)
  const openModal = useCallback((meal: Meal, opener: HTMLElement) => setSelected({ meal, opener }), [])
  const closeModal = useCallback(() => setSelected(null), [])

  // Remember the recipe in this history entry, so that both "Back to recipes" and the browser's
  // Back button return to it.
  const rememberRecipe = (meal: Meal) => {
    const state: CatalogState = { recipeId: meal.id }
    void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state })
  }

  const resultsRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const returnCardRef = useRef<HTMLLIElement>(null)
  const hasThreeColumns = useMediaQuery(THREE_COLUMN_QUERY)
  const hasFourColumns = useMediaQuery(FOUR_COLUMN_QUERY)
  const pageSize = hasFourColumns ? FOUR_COLUMN_PAGE_SIZE : hasThreeColumns ? THREE_COLUMN_PAGE_SIZE : PAGE_SIZE
  const meals = state.status === 'success' ? state.data : []
  const totalPages = getTotalPages(meals.length, pageSize)
  const rawPage = searchParams.get('page')

  // The screen width changed the page size and the page shown no longer exists: go to page 1.
  // `lostPage` is the `?page=` value to ignore until the effect below has removed it from the
  // URL. That happens in a transition, so without it the last page would show for a moment.
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)
  const [lostPage, setLostPage] = useState<string | null>(null)
  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    const shownPage = clampPage(rawPage, getTotalPages(meals.length, previousPageSize))
    if (state.status === 'success' && shownPage > totalPages) setLostPage(rawPage)
  }
  if (lostPage !== null && lostPage !== rawPage) setLostPage(null)

  // Back from a recipe page: show the page that has this recipe now. The screen width, and with
  // it the page size, may have changed in the meantime.
  const returnId = (location.state as CatalogState | null)?.recipeId
  const returnIndex = returnId === undefined ? -1 : meals.findIndex((meal) => meal.id === returnId)

  let page = clampPage(rawPage, totalPages)
  if (returnIndex >= 0) page = Math.floor(returnIndex / pageSize) + 1
  else if (rawPage === lostPage) page = 1

  // Keep the URL in step with the page shown. A link from a narrower screen can ask for page 7
  // of 4: page 4 shows, and the URL must say so, or a later width change would jump to page 7.
  // An empty answer has no pages and can be a passing API problem: the URL keeps its page then.
  const hasMeals = meals.length > 0
  useEffect(() => {
    if (!hasMeals) return
    if (returnId !== undefined) {
      // In the next frame: on Back the browser restores the old scroll position after this effect.
      const card = returnCardRef.current
      requestAnimationFrame(() => card?.scrollIntoView({ block: 'center' }))
    }
    const urlPage = rawPage === null ? 1 : Number.parseInt(rawPage, 10)
    if (returnId === undefined && urlPage === page) return
    // This also drops the history state: the return is done, and later width changes follow the usual rule.
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous)
        if (page <= 1) params.delete('page')
        else params.set('page', String(page))
        return params
      },
      { replace: true },
    )
  }, [hasMeals, returnId, rawPage, page, setSearchParams])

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
          <h2 ref={headingRef} id="results-heading" tabIndex={-1} className="font-display text-2xl font-semibold text-ink sm:text-3xl">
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
                <li key={meal.id} ref={meal.id === returnId ? returnCardRef : undefined} className="flex">
                  <RecipeCard meal={meal} onOpen={openModal} />
                </li>
              ))}
            </RecipeGrid>
            <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
          </>
        )}
      </section>

      {/* key: a new recipe gets a fresh modal, never the previous recipe's content. */}
      {selected && (
        <RecipeModal
          key={selected.meal.id}
          meal={selected.meal}
          opener={selected.opener}
          fallbackFocus={headingRef}
          onOpenRecipePage={rememberRecipe}
          onClose={closeModal}
        />
      )}
    </>
  )
}
