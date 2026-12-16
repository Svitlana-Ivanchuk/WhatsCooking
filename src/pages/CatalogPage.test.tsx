import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Profiler } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FAVORITES_STORAGE_KEY } from '../favorites/favoritesContext'
import { FavoritesProvider } from '../favorites/FavoritesProvider'
import { CatalogPage } from './CatalogPage'
import { RecipePage } from './RecipePage'

const THUMB = 'https://www.themealdb.com/images/media/meals/'

function meal(idMeal: string, strMeal: string) {
  return { idMeal, strMeal, strMealThumb: `${THUMB}${idMeal}.jpg`, strCategory: 'Beef', strArea: 'Filipino' }
}

/** API answers by search term; unknown terms find nothing, as TheMealDB does. */
const FIXTURES: Record<string, unknown[]> = {
  '': [meal('1', 'Flan'), meal('2', 'Cacik')],
  beef: [meal('53071', 'Beef Asado'), meal('52', 'Beef pho')],
  Pasta: [meal('60', 'Mediterranean Pasta Salad')],
  chicken: [meal('70', 'Chicken Curry')],
  cake: [meal('80', 'Chocolate Cake')],
  soup: [meal('90', 'Pea Soup')],
  // 25 recipes, named "Dish 1" to "Dish 25".
  dish: Array.from({ length: 25 }, (_, index) => meal(String(1001 + index), `Dish ${index + 1}`)),
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
}

function termOf(url: string): string {
  return new URL(url).searchParams.get('s') ?? ''
}

function answer(term: string) {
  return jsonResponse({ meals: FIXTURES[term] ?? null })
}

let fetchMock: ReturnType<typeof vi.fn<(url: string) => Promise<Response>>>

beforeEach(() => {
  fetchMock = vi.fn(async (url: string) => answer(termOf(url)))
  vi.stubGlobal('fetch', fetchMock)
})

function searchedTerms(): string[] {
  return fetchMock.mock.calls.map(([url]) => termOf(String(url)))
}

/** The URL query string, for tests that check it. */
function LocationSearch() {
  return <output data-testid="location">{useLocation().search}</output>
}

function renderCatalog(url = '/', onCommit: () => void = () => {}) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <FavoritesProvider>
        <Routes>
          <Route
            path="/"
            element={
              <Profiler id="catalog" onRender={onCommit}>
                <CatalogPage />
              </Profiler>
            }
          />
          <Route path="/recipe/:id" element={<RecipePage />} />
        </Routes>
        <LocationSearch />
      </FavoritesProvider>
    </MemoryRouter>,
  )
}

/** Renders the page and waits for the initial catalog. */
async function openCatalog() {
  const user = userEvent.setup()
  const view = renderCatalog()
  await screen.findByRole('heading', { name: 'Flan' })
  const input = screen.getByRole('searchbox', { name: 'Search recipes by name' })
  return { user, input, view }
}

/** Replaces the text in the search field, the way a user selects it all and types. */
async function replaceSearch(user: ReturnType<typeof userEvent.setup>, input: HTMLElement, text: string) {
  await user.clear(input)
  if (text) await user.type(input, text)
}

function cardNames(): string[] {
  return screen.queryAllByRole('article').map((card) => within(card).getByRole('heading').textContent ?? '')
}

/** Longer than the 400 ms debounce, so any pending search would have started. */
const pastDebounce = () => new Promise((resolve) => setTimeout(resolve, 700))

describe('CatalogPage search', () => {
  it('1. shows API recipes with names and photos', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'beef')

    await screen.findByRole('heading', { name: 'Beef Asado' })
    expect(screen.getByRole('heading', { name: 'Results for “beef”' })).toBeInTheDocument()
    expect(cardNames()).toEqual(['Beef Asado', 'Beef pho'])
    expect(screen.getByRole('img', { name: 'Beef Asado' })).toHaveAttribute('src', `${THUMB}53071.jpg`)
    expect(screen.getByRole('img', { name: 'Beef pho' })).toHaveAttribute('src', `${THUMB}52.jpg`)
  })

  it('2. replaces the results for a new query', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'beef')
    await screen.findByRole('heading', { name: 'Beef Asado' })

    await replaceSearch(user, input, 'Pasta')
    await screen.findByRole('heading', { name: 'Mediterranean Pasta Salad' })
    expect(cardNames()).toEqual(['Mediterranean Pasta Salad'])
  })

  it('3. shows the no-results message and no old cards', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'beef')
    await screen.findByRole('heading', { name: 'Beef Asado' })

    await replaceSearch(user, input, 'xyznonexistent123')
    await screen.findByRole('heading', { name: 'No recipes found. Try another search.' })
    expect(screen.getByText('Nothing matched “xyznonexistent123”.')).toBeInTheDocument()
    expect(cardNames()).toEqual([])
  })

  it('4. clearing with X brings back the catalog without an empty API request', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'beef')
    await screen.findByRole('heading', { name: 'Beef Asado' })
    const callsBefore = fetchMock.mock.calls.length

    await user.click(screen.getByRole('button', { name: 'Clear search' }))

    await screen.findByRole('heading', { name: 'Popular recipes' })
    expect(await screen.findByRole('heading', { name: 'Flan' })).toBeInTheDocument()
    expect(input).toHaveValue('')
    await pastDebounce()
    expect(searchedTerms().slice(callsBefore)).toEqual([])
  })

  it('4. clearing shows the cached catalog at once, without a loading skeleton', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'beef')
    await screen.findByRole('heading', { name: 'Beef Asado' })

    let skeletonShown = false
    const observer = new MutationObserver(() => {
      if (screen.queryByText('Loading recipes…')) skeletonShown = true
    })
    observer.observe(document.body, { childList: true, subtree: true })
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    await screen.findByRole('heading', { name: 'Flan' })
    observer.disconnect()

    expect(skeletonShown).toBe(false)
  })

  it('4. the Clear search button of the empty state also brings back the catalog without a request', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'xyznonexistent123')
    await screen.findByRole('heading', { name: 'No recipes found. Try another search.' })
    const callsBefore = fetchMock.mock.calls.length

    const buttons = screen.getAllByRole('button', { name: 'Clear search' })
    await user.click(buttons[buttons.length - 1])

    expect(await screen.findByRole('heading', { name: 'Flan' })).toBeInTheDocument()
    await pastDebounce()
    expect(searchedTerms().slice(callsBefore)).toEqual([])
  })

  it('5. spaces in an empty field do not start a search', async () => {
    const { user, input } = await openCatalog()
    const callsBefore = fetchMock.mock.calls.length

    await user.type(input, '   ')
    await pastDebounce()

    expect(searchedTerms().slice(callsBefore)).toEqual([])
    expect(screen.getByRole('heading', { name: 'Popular recipes' })).toBeInTheDocument()
  })

  it('5. replacing a query with spaces shows the catalog without an API request', async () => {
    const { user, input } = await openCatalog()
    await replaceSearch(user, input, 'beef')
    await screen.findByRole('heading', { name: 'Beef Asado' })
    const callsBefore = fetchMock.mock.calls.length

    await replaceSearch(user, input, '   ')

    expect(await screen.findByRole('heading', { name: 'Flan' })).toBeInTheDocument()
    await pastDebounce()
    expect(searchedTerms().slice(callsBefore)).toEqual([])
  })

  it('6. fast typing sends one request, and a late old response is not shown', async () => {
    let releaseChicken: () => void = () => {}
    fetchMock.mockImplementation(async (url: string) => {
      const term = termOf(url)
      if (term === 'chicken') await new Promise<void>((resolve) => (releaseChicken = resolve))
      return answer(term)
    })
    const { user, input } = await openCatalog()
    const callsBefore = fetchMock.mock.calls.length

    await user.type(input, 'chicken')
    await waitFor(() => expect(searchedTerms().slice(callsBefore)).toEqual(['chicken']))

    await replaceSearch(user, input, 'cake')
    await screen.findByRole('heading', { name: 'Chocolate Cake' })

    releaseChicken()
    await pastDebounce()
    expect(cardNames()).toEqual(['Chocolate Cake'])
    expect(searchedTerms().slice(callsBefore)).toEqual(['chicken', 'cake'])
  })

  it('7. shows an error when the API fails, and Try again recovers', async () => {
    const { user, input } = await openCatalog()
    fetchMock.mockImplementation(async () => {
      throw new TypeError('Failed to fetch')
    })

    await replaceSearch(user, input, 'soup')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load recipes")

    fetchMock.mockImplementation(async (url: string) => answer(termOf(url)))
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Pea Soup' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('9. a favorite added from search results stays after clearing and reloading', async () => {
    const { user, input, view } = await openCatalog()
    await replaceSearch(user, input, 'beef')
    await user.click(await screen.findByRole('button', { name: 'Add Beef Asado to favorites' }))
    expect(screen.getByRole('button', { name: 'Remove Beef Asado from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    await screen.findByRole('heading', { name: 'Popular recipes' })
    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')).toEqual(['53071'])

    // A reload starts the app again with only localStorage left.
    view.unmount()
    renderCatalog('/?q=beef')
    expect(await screen.findByRole('button', { name: 'Remove Beef Asado from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('CatalogPage recipe modal', () => {
  it('a click on a card opens the modal for that recipe, without a request', async () => {
    const { user } = await openCatalog()
    const callsBefore = fetchMock.mock.calls.length

    await user.click(screen.getByRole('button', { name: 'Cacik' }))

    const dialog = screen.getByRole('dialog', { name: 'Cacik' })
    expect(within(dialog).getByRole('heading', { level: 2, name: 'Cacik' })).toBeInTheDocument()
    expect(within(dialog).getByRole('img', { name: 'Cacik' })).toHaveAttribute('src', `${THUMB}2.jpg`)
    expect(fetchMock.mock.calls.length).toBe(callsBefore)
    // The catalog is still there behind the modal.
    expect(screen.getByRole('heading', { name: 'Popular recipes' })).toBeInTheDocument()
  })

  it('a click on the heart toggles the favorite and does not open the modal', async () => {
    const { user } = await openCatalog()

    await user.click(screen.getByRole('button', { name: 'Add Flan to favorites' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Flan from favorites' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('opening another recipe shows only that recipe', async () => {
    const { user } = await openCatalog()

    await user.click(screen.getByRole('button', { name: 'Flan' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close recipe' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cacik' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleName('Cacik')
    expect(dialog).not.toHaveTextContent('Flan')
  })

  it('returns focus to the card even when a click does not focus the button (Safari)', async () => {
    await openCatalog()
    const card = screen.getByRole('button', { name: 'Cacik' })
    // fireEvent.click does not move focus, like a mouse click in Safari.
    fireEvent.click(card)
    expect(card).not.toHaveFocus()

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close recipe' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(card).toHaveFocus()
  })

  it('closing keeps the favorites changed in the modal', async () => {
    const { user } = await openCatalog()

    await user.click(screen.getByRole('button', { name: 'Flan' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Add Flan to favorites' }))
    await user.click(within(dialog).getByRole('button', { name: 'Close recipe' }))

    expect(screen.getByRole('button', { name: 'Remove Flan from favorites' })).toHaveAttribute('aria-pressed', 'true')
    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')).toEqual(['1'])
  })
})

/** Gives jsdom a screen width: answers min-width and max-width queries, in px or rem. */
function stubScreenWidth(initialWidth: number) {
  let width = initialWidth
  const listeners = new Set<() => void>()
  const matches = (query: string) =>
    [...query.matchAll(/\((min|max)-width: ([\d.]+)(px|rem)\)/g)].every(([, side, value, unit]) => {
      const limit = Number(value) * (unit === 'rem' ? 16 : 1)
      return side === 'min' ? width >= limit : width <= limit
    }) && query.includes('width')
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matches(query)
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }))
  return (next: number) =>
    act(() => {
      width = next
      listeners.forEach((listener) => listener())
    })
}

const dishes = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => `Dish ${from + index}`)

async function openDishes(width: number, params = '', onCommit?: () => void) {
  const resize = stubScreenWidth(width)
  const user = userEvent.setup()
  renderCatalog(`/?q=dish${params}`, onCommit)
  await screen.findByText(/^25 recipes/)
  return { user, resize }
}

const summary = () => screen.getByText(/^25 recipes/).textContent
const urlSearch = () => screen.getByTestId('location').textContent

describe('CatalogPage page size', () => {
  it.each([
    [390, 4, 7],
    [639, 4, 7],
    [640, 4, 7],
    [641, 4, 7],
    [768, 4, 7],
    [1022, 4, 7],
    [1023, 4, 7],
    [1024, 6, 5],
    [1100, 6, 5],
    [1278, 6, 5],
    [1279, 6, 5],
    [1280, 8, 4],
    [1440, 8, 4],
  ])('at %i px shows %i cards and %i pages', async (width, cards, pages) => {
    await openDishes(width)
    expect(cardNames()).toEqual(dishes(1, cards))
    expect(summary()).toBe(`25 recipes · page 1 of ${pages}`)
  })

  it.each([
    [390, 7],
    [1100, 5],
    [1440, 4],
  ])('at %i px the %i pages show every recipe once', async (width, pages) => {
    const { user } = await openDishes(width)
    const seen = cardNames()
    for (let page = 2; page <= pages; page += 1) {
      await user.click(screen.getByRole('button', { name: 'Next page' }))
      await screen.findByText(`25 recipes · page ${page} of ${pages}`)
      seen.push(...cardNames())
    }
    expect(seen).toEqual(dishes(1, 25))
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('a width change goes to page 1 when the page no longer exists, and stays there', async () => {
    // Every state React puts on the screen: the last page must not show on the way to page 1.
    const summaries = new Set<string | null | undefined>()
    const { resize } = await openDishes(390, '&page=7', () =>
      summaries.add(screen.queryByText(/^25 recipes/)?.textContent),
    )
    expect(summary()).toBe('25 recipes · page 7 of 7')

    summaries.clear()
    resize(1440)
    await waitFor(() => expect(urlSearch()).toBe('?q=dish'))
    expect([...summaries]).toEqual(['25 recipes · page 1 of 4'])
    expect(cardNames()).toEqual(dishes(1, 8))

    resize(390)
    expect(summary()).toBe('25 recipes · page 1 of 7')
  })

  it('a width change keeps the page number when the page still exists', async () => {
    const { resize } = await openDishes(390, '&page=3')
    expect(cardNames()).toEqual(dishes(9, 12))

    resize(1440)
    expect(summary()).toBe('25 recipes · page 3 of 4')
    expect(cardNames()).toEqual(dishes(17, 24))
    expect(urlSearch()).toBe('?q=dish&page=3')
  })

  it('a link to a page that does not exist opens the last page', async () => {
    await openDishes(1440, '&page=7')
    expect(summary()).toBe('25 recipes · page 4 of 4')
    expect(cardNames()).toEqual(['Dish 25'])
    // The URL follows the page on the screen.
    await waitFor(() => expect(urlSearch()).toBe('?q=dish&page=4'))
  })

  it('after a link to a page that does not exist, a narrower screen keeps the page shown', async () => {
    const { resize } = await openDishes(1440, '&page=7')
    await waitFor(() => expect(summary()).toBe('25 recipes · page 4 of 4'))

    resize(390)
    expect(summary()).toBe('25 recipes · page 4 of 7')
    expect(cardNames()).toEqual(dishes(13, 16))
    expect(urlSearch()).toBe('?q=dish&page=4')
  })

  it('an empty API answer keeps the page in the URL', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ meals: null }))
    renderCatalog('/?q=dish&page=3')
    await screen.findByRole('heading', { name: 'No recipes found. Try another search.' })
    await pastDebounce()
    expect(urlSearch()).toBe('?q=dish&page=3')
  })

  it('focuses the results heading when the card that opened the modal is gone', async () => {
    const { user, resize } = await openDishes(768, '&page=2')
    await user.click(screen.getByRole('button', { name: 'Dish 5' }))
    resize(1024)
    expect(cardNames()).toEqual(dishes(7, 12))

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close recipe' }))
    expect(screen.getByRole('heading', { name: 'Results for “dish”' })).toHaveFocus()
  })

  it('removes an invalid page from the URL', async () => {
    await openDishes(1440, '&page=abc')
    expect(summary()).toBe('25 recipes · page 1 of 4')
    await waitFor(() => expect(urlSearch()).toBe('?q=dish'))
  })

  it('does not change the URL of a valid page', async () => {
    await openDishes(1440, '&page=3')
    await pastDebounce()
    expect(summary()).toBe('25 recipes · page 3 of 4')
    expect(urlSearch()).toBe('?q=dish&page=3')
  })
})

describe('CatalogPage return from a recipe page', () => {
  /** Opens the recipe page from the modal. The recipe page looks the recipe up with its own request. */
  async function openRecipePage(user: ReturnType<typeof userEvent.setup>, name: string) {
    fetchMock.mockImplementation(async (url: string) => {
      const id = new URL(url).searchParams.get('i')
      if (!id) return answer(termOf(url))
      return jsonResponse({ meals: [meal(id, name)] })
    })
    await user.click(screen.getByRole('button', { name }))
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Open recipe page' }))
    await screen.findByRole('heading', { level: 1, name })
  }

  it('opens the page that has the recipe at the new width, and scrolls to its card', async () => {
    const { user, resize } = await openDishes(390, '&page=4')
    await openRecipePage(user, 'Dish 14')
    resize(1440)
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')

    await user.click(screen.getByRole('link', { name: 'Back to recipes' }))

    await screen.findByText('25 recipes · page 2 of 4')
    expect(cardNames()).toEqual(dishes(9, 16))
    await waitFor(() => expect(urlSearch()).toBe('?q=dish&page=2'))
    await waitFor(() => expect(scroll).toHaveBeenCalled())
    expect(scroll.mock.contexts[0]).toHaveTextContent('Dish 14')

    // Browsing goes on as usual from here.
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    await screen.findByText('25 recipes · page 3 of 4')
    expect(cardNames()).toEqual(dishes(17, 24))
  })

  it('keeps the page when the width did not change', async () => {
    const { user } = await openDishes(390, '&page=4')
    await openRecipePage(user, 'Dish 14')
    await user.click(screen.getByRole('link', { name: 'Back to recipes' }))

    await screen.findByText('25 recipes · page 4 of 7')
    expect(urlSearch()).toBe('?q=dish&page=4')
  })

  it('a width change after the return follows the usual rule: page 1 when the page is gone', async () => {
    const { user, resize } = await openDishes(390, '&page=7')
    await openRecipePage(user, 'Dish 25')
    await user.click(screen.getByRole('link', { name: 'Back to recipes' }))
    await screen.findByText('25 recipes · page 7 of 7')
    await pastDebounce()

    resize(1440)
    expect(summary()).toBe('25 recipes · page 1 of 4')
  })
})
