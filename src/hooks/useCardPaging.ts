import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  FOUR_COLUMN_PAGE_SIZE,
  FOUR_COLUMN_QUERY,
  PAGE_SIZE,
  THREE_COLUMN_PAGE_SIZE,
  THREE_COLUMN_QUERY,
  clampPage,
  getTotalPages,
} from '../components/paging'
import type { Meal } from '../types/meal'
import { useMediaQuery } from './useMediaQuery'

/** History state of a list entry that the user left through "Open recipe page". */
interface ListState {
  recipeId?: string
}

/**
 * Paging of a recipe list, kept in `?page=`. The page size follows the columns of RecipeGrid.
 * `ids` are the recipes of the whole list, in order; pass an empty list while they are loading.
 */
export function useCardPaging(ids: string[]) {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const resultsRef = useRef<HTMLElement>(null)
  const returnCardRef = useRef<HTMLLIElement>(null)
  const hasThreeColumns = useMediaQuery(THREE_COLUMN_QUERY)
  const hasFourColumns = useMediaQuery(FOUR_COLUMN_QUERY)
  const pageSize = hasFourColumns ? FOUR_COLUMN_PAGE_SIZE : hasThreeColumns ? THREE_COLUMN_PAGE_SIZE : PAGE_SIZE
  const totalPages = getTotalPages(ids.length, pageSize)
  const rawPage = searchParams.get('page')

  // The screen width changed the page size and the page shown no longer exists: go to page 1.
  // `lostPage` is the `?page=` value to ignore until the effect below has removed it from the
  // URL. That happens in a transition, so without it the last page would show for a moment.
  const [previousPageSize, setPreviousPageSize] = useState(pageSize)
  const [lostPage, setLostPage] = useState<string | null>(null)
  if (pageSize !== previousPageSize) {
    setPreviousPageSize(pageSize)
    const shownPage = clampPage(rawPage, getTotalPages(ids.length, previousPageSize))
    if (shownPage > totalPages) setLostPage(rawPage)
  }
  if (lostPage !== null && lostPage !== rawPage) setLostPage(null)

  // Back from a recipe page: show the page that has this recipe now. The screen width, and with
  // it the page size, may have changed in the meantime.
  const returnId = (location.state as ListState | null)?.recipeId
  const returnIndex = returnId === undefined ? -1 : ids.indexOf(returnId)

  let page = clampPage(rawPage, totalPages)
  if (returnIndex >= 0) page = Math.floor(returnIndex / pageSize) + 1
  else if (rawPage === lostPage) page = 1

  // Keep the URL in step with the page shown. A link from a narrower screen can ask for page 7
  // of 4: page 4 shows, and the URL must say so, or a later width change would jump to page 7.
  // An empty answer has no pages and can be a passing API problem: the URL keeps its page then.
  const hasItems = ids.length > 0
  useEffect(() => {
    if (!hasItems) return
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
  }, [hasItems, returnId, rawPage, page, setSearchParams])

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

  // Remember the recipe in this history entry, so that both "Back to recipes" and the browser's
  // Back button return to it.
  const rememberRecipe = (meal: Meal) => {
    const state: ListState = { recipeId: meal.id }
    void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state })
  }

  return {
    page,
    pageSize,
    totalPages,
    goToPage,
    rememberRecipe,
    /** The top of the list: a page change scrolls here. */
    resultsRef,
    /** The recipe to return to; give its card `returnCardRef`. */
    returnId,
    returnCardRef,
  }
}
