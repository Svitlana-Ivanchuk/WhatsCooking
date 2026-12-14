import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FAVORITES_STORAGE_KEY } from '../favorites/favoritesContext'
import { FavoritesProvider } from '../favorites/FavoritesProvider'
import { CatalogPage } from './CatalogPage'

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

function renderCatalog(url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <FavoritesProvider>
        <Routes>
          <Route path="/" element={<CatalogPage />} />
        </Routes>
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
