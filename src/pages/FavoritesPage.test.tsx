import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, type InitialEntry } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { FAVORITES_STORAGE_KEY } from '../favorites/favoritesContext'
import { FavoritesProvider } from '../favorites/FavoritesProvider'

/**
 * lookup.php finds "Dish N" for the id N, except the ids in `missing`. search.php finds Dish 1 to 3.
 * Loaded recipes stay in memory between tests, so a test about loading needs ids of its own.
 */
let missing: Set<string>
let fetchMock: ReturnType<typeof vi.fn<(url: string) => Promise<Response>>>

const dish = (id: string) => ({ idMeal: id, strMeal: `Dish ${id}` })
const jsonResponse = (body: unknown) => new Response(JSON.stringify(body))

async function answer(url: string) {
  const id = new URL(url).searchParams.get('i')
  if (id === null) return jsonResponse({ meals: ['1', '2', '3'].map(dish) })
  return jsonResponse({ meals: missing.has(id) ? null : [dish(id)] })
}

beforeEach(() => {
  missing = new Set()
  fetchMock = vi.fn(answer)
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('scrollTo', () => {})
})

/** Makes matchMedia answer for a screen of this width. The result changes the width. */
function stubScreenWidth(initial: number) {
  let width = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      const limit = /\(min-width: ([\d.]+)rem\)/.exec(query)
      return limit !== null && width >= Number(limit[1]) * 16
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

function CurrentUrl() {
  const { pathname, search } = useLocation()
  return <output data-testid="url">{pathname + search}</output>
}

/** `ids` in the order they were added. */
function save(ids: string[]) {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids))
}

function renderApp(url: InitialEntry = '/favorites') {
  const user = userEvent.setup()
  const view = render(
    <MemoryRouter initialEntries={[url]}>
      <FavoritesProvider>
        <App />
        <CurrentUrl />
      </FavoritesProvider>
    </MemoryRouter>,
  )
  return { user, view }
}

const range = (from: number, to: number) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, index) => String(from + (to < from ? -index : index)))
const names = (ids: string[]) => ids.map((id) => `Dish ${id}`)
const cardNames = () =>
  screen.queryAllByRole('article').map((card) => within(card).getByRole('heading').textContent ?? '')
const stored = () => JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? 'null') as unknown
const url = () => screen.getByTestId('url').textContent
const headerLink = (count: number) =>
  within(screen.getByRole('banner')).getByRole('link', { name: `${count} favorite ${count === 1 ? 'recipe' : 'recipes'}` })
const removeButton = (id: string) => screen.getByRole('button', { name: `Remove Dish ${id} from favorites` })

describe('FavoritesPage', () => {
  it('opens from the heart in the header, with the newest favorite first', async () => {
    const { user } = renderApp('/')
    await user.click(await screen.findByRole('button', { name: 'Add Dish 2 to favorites' }))
    await user.click(screen.getByRole('button', { name: 'Add Dish 1 to favorites' }))
    await user.click(headerLink(2))

    expect(await screen.findByRole('heading', { level: 1, name: 'Favorite recipes' })).toBeInTheDocument()
    expect(url()).toBe('/favorites')
    expect(cardNames()).toEqual(['Dish 1', 'Dish 2'])
  })

  it('shows saved favorites again after a reload', async () => {
    save(['901', '902'])
    const first = renderApp()
    await screen.findByRole('heading', { name: 'Dish 901' })
    first.view.unmount()

    renderApp()
    await screen.findByRole('heading', { name: 'Dish 901' })
    expect(cardNames()).toEqual(['Dish 902', 'Dish 901'])
    expect(headerLink(2)).toBeInTheDocument()
  })

  it('shows only the text when there are no favorites', () => {
    renderApp()
    const main = screen.getByRole('main')
    expect(within(main).getByText('You have no favorite recipes yet')).toBeInTheDocument()
    expect(within(main).queryByRole('button')).not.toBeInTheDocument()
    expect(within(main).queryByRole('listitem', { hidden: true })).not.toBeInTheDocument()
    expect(within(main).queryByText(/^0 recipes/)).not.toBeInTheDocument()
    expect(headerLink(0)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('removing the last favorite shows the empty state', async () => {
    save(['1'])
    const { user } = renderApp()
    await screen.findByRole('article')
    await user.click(removeButton('1'))
    expect(screen.getByText('You have no favorite recipes yet')).toBeInTheDocument()
    expect(headerLink(0)).toBeInTheDocument()
    expect(stored()).toEqual([])
  })

  it('the heart on a card removes it at once and moves the focus to the heading', async () => {
    save(['1', '2', '3'])
    const { user } = renderApp()
    await screen.findByRole('heading', { name: 'Dish 2' })
    await user.click(removeButton('2'))

    expect(cardNames()).toEqual(['Dish 3', 'Dish 1'])
    expect(headerLink(2)).toBeInTheDocument()
    expect(stored()).toEqual(['1', '3'])
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('keeps the other cards while the recipe from the next page loads', async () => {
    save(range(801, 805)) // page 1 shows 805 to 802
    const { user } = renderApp()
    await screen.findByRole('heading', { name: 'Dish 805' })
    let finish = () => {}
    fetchMock.mockImplementation(
      (requested) => new Promise((resolve) => (finish = () => void answer(requested).then(resolve))),
    )

    await user.click(removeButton('804'))
    expect(cardNames()).toEqual(names(['805', '803', '802']))
    expect(fetchMock).toHaveBeenLastCalledWith(expect.stringContaining('lookup.php?i=801'), expect.anything())

    finish()
    await screen.findByRole('heading', { name: 'Dish 801' })
    expect(cardNames()).toEqual(names(['805', '803', '802', '801']))
  })

  it('removing in the modal removes the card and keeps the modal open, so it can be added back', async () => {
    save(['1', '2'])
    const { user } = renderApp()
    await user.click(await screen.findByRole('button', { name: 'Dish 1' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Remove Dish 1 from favorites' }))
    expect(cardNames()).toEqual(['Dish 2'])
    expect(headerLink(1)).toBeInTheDocument()

    await user.click(dialog.getByRole('button', { name: 'Add Dish 1 to favorites' }))
    expect(cardNames()).toEqual(['Dish 1', 'Dish 2'])

    await user.click(dialog.getByRole('button', { name: 'Remove Dish 1 from favorites' }))
    await user.click(dialog.getByRole('button', { name: 'Close recipe' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('a favorite removed on the recipe page is gone after going back', async () => {
    save(['1', '2'])
    const { user } = renderApp()
    await user.click(await screen.findByRole('button', { name: 'Dish 1' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Open recipe page' }))
    await screen.findByRole('heading', { level: 1, name: 'Dish 1' })
    await user.click(removeButton('1'))
    expect(headerLink(1)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Back to recipes' }))
    await screen.findByRole('heading', { name: 'Favorite recipes' })
    expect(cardNames()).toEqual(['Dish 2'])
  })

  it('shows an error when a recipe cannot be loaded, and loads it on "Try again"', async () => {
    save(['701'])
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    const { user } = renderApp()
    await screen.findByRole('alert')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Dish 701' })).toBeInTheDocument()
  })

  it('a favorite that TheMealDB no longer has can still be seen and removed', async () => {
    save(['601', '602'])
    missing.add('601')
    const { user } = renderApp()
    await screen.findByRole('heading', { name: 'Untitled recipe' })
    expect(cardNames()).toEqual(['Dish 602', 'Untitled recipe'])
    await user.click(screen.getByRole('button', { name: 'Remove Untitled recipe from favorites' }))
    expect(cardNames()).toEqual(['Dish 602'])
    expect(stored()).toEqual(['602'])
  })
})

describe('FavoritesPage loading problems', () => {
  /** lookup.php fails for this id, and works for the others. */
  const failFor = (id: string) =>
    fetchMock.mockImplementation(async (requested) => {
      if (requested.endsWith(`i=${id}`)) throw new Error('offline')
      return answer(requested)
    })

  it('a failed recipe leaves the loaded cards and the pagination on the screen', async () => {
    save(range(501, 505)) // page 1 shows 505 to 502
    const { user } = renderApp()
    await screen.findByRole('heading', { name: 'Dish 505' })
    failFor('501')
    await user.click(removeButton('504'))

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load some recipes")
    expect(cardNames()).toEqual(names(['505', '503', '502']))

    fetchMock.mockImplementation(answer)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByRole('heading', { name: 'Dish 501' })
    expect(cardNames()).toEqual(names(['505', '503', '502', '501']))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('a recipe that always fails does not hide the others or the page buttons', async () => {
    save(range(511, 515)) // page 1 shows 515 to 512
    failFor('514')
    const { user } = renderApp()
    await screen.findByRole('alert')
    expect(cardNames()).toEqual(names(['515', '513', '512']))

    await user.click(screen.getByRole('button', { name: 'Next page' }))
    await screen.findByRole('heading', { name: 'Dish 511' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('an untitled recipe stays on the screen, with no new request, when another one is removed', async () => {
    save(['521', '522', '523'])
    missing.add('521')
    const { user } = renderApp()
    await screen.findByRole('heading', { name: 'Untitled recipe' })
    const requests = fetchMock.mock.calls.length

    await user.click(removeButton('522'))
    expect(cardNames()).toEqual(['Dish 523', 'Untitled recipe'])
    expect(fetchMock).toHaveBeenCalledTimes(requests)
  })

  it('going back scrolls to the place of the recipe while its card still loads', async () => {
    save(range(531, 534)) // shows 534 to 531
    fetchMock.mockImplementation(() => new Promise(() => {}))
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderApp({ pathname: '/favorites', state: { recipeId: '532' } })

    await waitFor(() => expect(scroll).toHaveBeenCalled())
    const places = [...screen.getByRole('main').querySelectorAll('ul > li')]
    expect(places.indexOf(scroll.mock.contexts[0] as Element)).toBe(2)
  })
})

describe('FavoritesPage paging', () => {
  beforeEach(() => save(range(1, 25)))

  it.each([
    [390, 4, 7],
    [640, 4, 7],
    [641, 4, 7],
    [768, 4, 7],
    [1023, 4, 7],
    [1024, 6, 5],
    [1100, 6, 5],
    [1279, 6, 5],
    [1280, 8, 4],
    [1440, 8, 4],
  ])('at %i px shows %i of 25 cards on each of the %i pages, and every recipe once', async (width, cards, pages) => {
    stubScreenWidth(width)
    const { user } = renderApp()
    await screen.findByRole('heading', { name: 'Dish 25' })
    expect(cardNames()).toHaveLength(cards)
    const seen = cardNames()
    for (let page = 2; page <= pages; page += 1) {
      await user.click(screen.getByRole('button', { name: 'Next page' }))
      await screen.findByText(`25 recipes · page ${page} of ${pages}`)
      await screen.findByRole('heading', { name: `Dish ${25 - (page - 1) * cards}` })
      seen.push(...cardNames())
    }
    expect(seen).toEqual(names(range(25, 1)))
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('removing the only card of the last page goes to the new last page', async () => {
    stubScreenWidth(390)
    const { user } = renderApp('/favorites?page=7')
    await screen.findByRole('heading', { name: 'Dish 1' })
    await user.click(removeButton('1'))

    expect(await screen.findByText('24 recipes · page 6 of 6')).toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Dish 2' })
    expect(cardNames()).toEqual(names(range(5, 2)))
    await waitFor(() => expect(url()).toBe('/favorites?page=6'))
  })

  it('a width change goes to page 1 when the page no longer exists, and keeps it otherwise', async () => {
    const resize = stubScreenWidth(390)
    renderApp('/favorites?page=7')
    await screen.findByText('25 recipes · page 7 of 7')
    resize(1440)
    expect(screen.getByText('25 recipes · page 1 of 4')).toBeInTheDocument()
    await waitFor(() => expect(url()).toBe('/favorites'))
    resize(1100)
    expect(screen.getByText('25 recipes · page 1 of 5')).toBeInTheDocument()
  })
})
