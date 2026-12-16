import { useCallback, useEffect, useRef, useState } from 'react'
import { getKnownMeal, getMealsByIds } from '../api/mealdb'
import { Pagination } from '../components/Pagination'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeGrid } from '../components/RecipeGrid'
import { RecipeModal } from '../components/RecipeModal'
import { ErrorState, NoFavoritesState, RecipeCardSkeleton } from '../components/StatusStates'
import { useFavorites } from '../favorites/favoritesContext'
import { useAsync } from '../hooks/useAsync'
import { useCardPaging } from '../hooks/useCardPaging'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import type { Meal } from '../types/meal'

export function FavoritesPage() {
  useDocumentTitle('Favorite recipes')
  const { favoriteIds, count } = useFavorites()
  const ids = favoriteIds.toReversed() // the newest first
  const { page, pageSize, totalPages, goToPage, rememberRecipe, resultsRef, returnId, returnCardRef } =
    useCardPaging(ids)

  // Only ids are stored, so load the recipes of the page on the screen.
  const visibleIds = ids.slice((page - 1) * pageSize, page * pageSize)
  const known = visibleIds.map(getKnownMeal)
  const { state, retry } = useAsync(
    `favorites:${visibleIds.join()}`,
    (signal) => getMealsByIds(visibleIds, signal),
    known.every((meal) => meal !== undefined) ? known : undefined,
  )
  // While some recipes load, or after they failed, the other cards stay on the screen.
  const cards: (Meal | undefined)[] = state.status === 'success' ? state.data : known
  const failed = state.status === 'error'
  const hasCards = cards.some(Boolean)

  const [selected, setSelected] = useState<{ meal: Meal; opener: HTMLElement } | null>(null)
  const openModal = useCallback((meal: Meal, opener: HTMLElement) => setSelected({ meal, opener }), [])
  const closeModal = useCallback(() => setSelected(null), [])

  // A removed card takes the focused heart with it: give the keyboard a place to go on from.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousCount = useRef(count)
  useEffect(() => {
    if (count < previousCount.current && document.activeElement === document.body) {
      headingRef.current?.focus({ preventScroll: true })
    }
    previousCount.current = count
  }, [count])

  return (
    <>
      <section
        ref={resultsRef}
        aria-labelledby="favorites-heading"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-8 pb-20 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 ref={headingRef} id="favorites-heading" tabIndex={-1} className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Favorite recipes
          </h1>
          {count > 0 && (
            <p className="text-sm text-ink-soft" aria-live="polite">
              {count} {count === 1 ? 'recipe' : 'recipes'}
              {totalPages > 1 && ` · page ${page} of ${totalPages}`}
            </p>
          )}
        </div>

        {count === 0 ? (
          <NoFavoritesState />
        ) : (
          <>
            {state.status === 'loading' && (
              <p role="status" className="sr-only">
                Loading recipes…
              </p>
            )}
            {(hasCards || !failed) && (
              <RecipeGrid>
                {visibleIds.map((id, index) => {
                  const meal = cards[index]
                  const ref = id === returnId ? returnCardRef : undefined
                  // A failed recipe has no card; the message below the grid offers to load it again.
                  if (!meal) return failed ? null : <RecipeCardSkeleton key={id} ref={ref} />
                  return (
                    <li key={id} ref={ref} className="flex">
                      <RecipeCard meal={meal} onOpen={openModal} />
                    </li>
                  )
                })}
              </RecipeGrid>
            )}
            {failed && (
              <ErrorState title={hasCards ? "We couldn't load some recipes" : undefined} onRetry={retry} />
            )}
            <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
          </>
        )}
      </section>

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
