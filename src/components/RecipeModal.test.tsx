import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { FavoritesProvider } from '../favorites/FavoritesProvider'
import type { Meal } from '../types/meal'
import { RecipeModal } from './RecipeModal'

const FULL: Meal = {
  id: '52772',
  name: 'Teriyaki Chicken',
  thumbnail: 'https://www.themealdb.com/images/media/meals/teriyaki.jpg',
  category: 'Chicken',
  area: 'Japanese',
  country: 'Japan',
  instructions: 'Preheat oven.\r\n\r\nBake 30 minutes.',
  ingredients: [
    { name: 'Soy sauce', measure: '3/4 cup' },
    { name: 'Garlic' },
  ],
  videoUrl: 'https://www.youtube.com/watch?v=4aZr5hZXP_s',
  sourceUrl: 'https://example.com/teriyaki',
}

const BARE: Meal = { id: '9', name: 'Satee', ingredients: [] }

function renderModal(meal: Meal, onClose = vi.fn()) {
  render(
    <MemoryRouter>
      <FavoritesProvider>
        <RecipeModal meal={meal} onClose={onClose} />
      </FavoritesProvider>
    </MemoryRouter>,
  )
  return { onClose, dialog: screen.getByRole('dialog') }
}

describe('RecipeModal content', () => {
  it('shows every available field of the recipe', () => {
    const { dialog } = renderModal(FULL)

    expect(dialog).toHaveAccessibleName('Teriyaki Chicken')
    expect(within(dialog).getByRole('heading', { level: 2, name: 'Teriyaki Chicken' })).toBeInTheDocument()
    expect(within(dialog).getByRole('img', { name: 'Teriyaki Chicken' })).toHaveAttribute('src', FULL.thumbnail)
    const tags = within(dialog).getByRole('list', { name: 'Recipe details' })
    expect(tags).toHaveTextContent('Category: Chicken')
    expect(tags).toHaveTextContent('Cuisine: Japanese')
    expect(tags).toHaveTextContent('Country: Japan')

    const ingredients = within(dialog).getByRole('region', { name: 'Ingredients' })
    const rows = within(ingredients).getAllByRole('listitem').map((row) => row.textContent)
    expect(rows).toEqual(['Soy sauce3/4 cup', 'Garlic'])

    const instructions = within(dialog).getByRole('region', { name: 'Instructions' })
    expect(within(instructions).getAllByText(/./, { selector: 'p' }).map((p) => p.textContent)).toEqual([
      'Preheat oven.',
      'Bake 30 minutes.',
    ])

    expect(within(dialog).getByRole('link', { name: /Watch video/ })).toHaveAttribute('href', FULL.videoUrl)
    expect(within(dialog).getByRole('link', { name: /Original recipe/ })).toHaveAttribute('href', FULL.sourceUrl)
    expect(within(dialog).getByRole('link', { name: 'Open recipe page' })).toHaveAttribute('href', '/recipe/52772')
  })

  it('hides every section without data and never prints undefined or null', () => {
    const { dialog } = renderModal(BARE)

    expect(within(dialog).getByRole('heading', { name: 'Satee' })).toBeInTheDocument()
    expect(within(dialog).queryByRole('list', { name: 'Recipe details' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('heading', { name: 'Ingredients' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('heading', { name: 'Instructions' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: /Watch video/ })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: /Original recipe/ })).not.toBeInTheDocument()
    expect(dialog.textContent).not.toMatch(/undefined|null/i)
    expect(dialog.innerHTML).not.toMatch(/undefined|null/i)
  })

  it('hides the country chip when it repeats the cuisine', () => {
    const { dialog } = renderModal({ ...BARE, area: 'Argentina', country: 'Argentina' })
    const tags = within(dialog).getByRole('list', { name: 'Recipe details' })
    expect(within(tags).getAllByRole('listitem')).toHaveLength(1)
  })
})

describe('RecipeModal closing', () => {
  it('closes with the X button', async () => {
    const user = userEvent.setup()
    const { onClose, dialog } = renderModal(FULL)
    await user.click(within(dialog).getByRole('button', { name: 'Close recipe' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on Esc (the dialog cancel event) and keeps itself open until unmounted', () => {
    const { onClose, dialog } = renderModal(FULL)
    const cancel = new Event('cancel', { cancelable: true })
    fireEvent(dialog, cancel)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(cancel.defaultPrevented).toBe(true)
  })

  it('closes on a click on the backdrop, not on a click inside', async () => {
    const user = userEvent.setup()
    const { onClose, dialog } = renderModal(FULL)

    await user.click(within(dialog).getByRole('heading', { name: 'Teriyaki Chicken' }))
    await user.click(within(dialog).getByRole('region', { name: 'Instructions' }))
    expect(onClose).not.toHaveBeenCalled()

    // Outside the content, the click target is the <dialog> itself (its ::backdrop).
    await user.click(dialog)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('tells the parent when the browser closes the dialog by itself (back gesture, repeated Esc)', () => {
    const { onClose, dialog } = renderModal(FULL)
    dialog.removeAttribute('open') // the browser closed it without a cancel event
    fireEvent(dialog, new Event('close'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ignores a close event while the dialog is open again (StrictMode effect re-run)', () => {
    const { onClose, dialog } = renderModal(FULL)
    expect(dialog).toHaveAttribute('open')
    fireEvent(dialog, new Event('close'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('does not close when a press starts inside and ends on the backdrop', () => {
    const { onClose, dialog } = renderModal(FULL)
    fireEvent.mouseDown(within(dialog).getByRole('heading', { name: 'Teriyaki Chicken' }))
    fireEvent.click(dialog)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('toggling the favorite inside does not close the modal', async () => {
    const user = userEvent.setup()
    const { onClose, dialog } = renderModal(FULL)
    await user.click(within(dialog).getByRole('button', { name: 'Add Teriyaki Chicken to favorites' }))
    expect(within(dialog).getByRole('button', { name: 'Remove Teriyaki Chicken from favorites' })).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })
})

/** A page with an opener button, like a recipe card, and the modal it controls. */
function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <MemoryRouter>
      <FavoritesProvider>
        <button type="button" onClick={() => setOpen(true)}>
          Open Teriyaki
        </button>
        {open && <RecipeModal meal={FULL} onClose={() => setOpen(false)} />}
      </FavoritesProvider>
    </MemoryRouter>
  )
}

describe('RecipeModal page effects', () => {
  it('locks page scrolling while open and restores it after closing', async () => {
    const user = userEvent.setup()
    document.documentElement.style.overflow = 'auto'
    render(<Harness />)

    await user.click(screen.getByRole('button', { name: 'Open Teriyaki' }))
    expect(document.documentElement.style.overflow).toBe('hidden')

    await user.click(screen.getByRole('button', { name: 'Close recipe' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow).toBe('auto')
    document.documentElement.style.overflow = ''
  })

  it('returns focus to the element that opened it', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open Teriyaki' })

    await user.click(opener)
    await user.click(screen.getByRole('button', { name: 'Close recipe' }))
    expect(opener).toHaveFocus()
  })
})
