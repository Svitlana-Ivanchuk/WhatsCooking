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
