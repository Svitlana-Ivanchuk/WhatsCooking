import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FavoritesProvider } from '../favorites/FavoritesProvider'
import { RecipePage } from './RecipePage'

const MEALS: Record<string, unknown> = {
  '52772': {
    idMeal: '52772',
    strMeal: 'Teriyaki Chicken',
    strInstructions: 'Bake it.',
    strIngredient1: 'Soy sauce',
    strMeasure1: '3/4 cup',
    strIngredient2: 'Garlic',
    strMeasure2: ' ',
    strIngredient3: '',
    strMeasure3: '',
  },
  '9': { idMeal: '9', strMeal: 'Satee', strInstructions: 'Grill it.', strIngredient1: ' ', strMeasure1: ' ' },
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const id = new URL(url).searchParams.get('i') ?? ''
      const meal = MEALS[id]
      return new Response(JSON.stringify({ meals: meal ? [meal] : null }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }),
  )
})

function renderRecipe(id: string) {
  render(
    <MemoryRouter initialEntries={[`/recipe/${id}`]}>
      <FavoritesProvider>
        <Routes>
          <Route path="/recipe/:id" element={<RecipePage />} />
        </Routes>
      </FavoritesProvider>
    </MemoryRouter>,
  )
}

describe('RecipePage ingredients', () => {
  it('lists the ingredients with their measures', async () => {
    renderRecipe('52772')
    const section = await screen.findByRole('region', { name: 'Ingredients' })
    expect(within(section).getByRole('heading', { level: 2, name: 'Ingredients' })).toBeInTheDocument()
    expect(within(section).getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      'Soy sauce3/4 cup',
      'Garlic',
    ])
  })

  it('has no ingredients section when the recipe has no ingredients', async () => {
    renderRecipe('9')
    await screen.findByRole('heading', { level: 1, name: 'Satee' })
    expect(screen.queryByRole('heading', { name: 'Ingredients' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Instructions' })).toBeInTheDocument()
  })
})

describe('RecipePage links', () => {
  const VIDEO = 'https://www.youtube.com/watch?v=abc'
  const SOURCE = 'https://example.com/recipe'

  async function openRecipe(links: Record<string, unknown>) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ meals: [{ idMeal: '7', strMeal: 'Flan', ...links }] }))),
    )
    renderRecipe('7')
    await screen.findByRole('heading', { level: 1, name: 'Flan' })
  }
  const video = () => screen.queryByRole('link', { name: /Watch video/ })
  const source = () => screen.queryByRole('link', { name: /Original recipe/ })

  it('links to the video and the original recipe, each in a new tab', async () => {
    await openRecipe({ strYoutube: VIDEO, strSource: SOURCE })
    expect(video()).toHaveAttribute('href', VIDEO)
    expect(source()).toHaveAttribute('href', SOURCE)
    for (const link of [video(), source()]) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer')
    }
  })

  it('shows only the link that the recipe has', async () => {
    await openRecipe({ strYoutube: VIDEO, strSource: '' })
    expect(video()).toBeInTheDocument()
    expect(source()).not.toBeInTheDocument()
  })

  it.each([[null], [undefined], [''], ['not a url'], ['javascript:alert(1)']])(
    'shows no link and no empty block for %j',
    async (bad) => {
      await openRecipe({ strYoutube: bad, strSource: bad })
      expect(video()).not.toBeInTheDocument()
      expect(source()).not.toBeInTheDocument()
      // The heart is the last thing in the title block.
      const titleBlock = screen.getByRole('heading', { level: 1 }).parentElement
      expect(titleBlock?.lastElementChild).toContainElement(
        screen.getByRole('button', { name: 'Add Flan to favorites' }),
      )
      expect(document.body).not.toHaveTextContent(/undefined|null/)
    },
  )
})
