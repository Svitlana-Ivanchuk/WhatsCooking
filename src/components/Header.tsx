import { ChefHat, Heart } from 'lucide-react'
import { Link } from 'react-router'
import { ThemeToggle } from './ThemeToggle'
import { useFavorites } from '../favorites/favoritesContext'

export function Header() {
  const { count } = useFavorites()

  return (
    <header className="sticky top-0 z-20 border-b border-ink/5 bg-cream/80 dark:border-line backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-2.5 rounded-full">
          <span className="grid size-9 place-items-center rounded-xl bg-paprika-500 text-on-accent shadow-sm transition-transform group-hover:-rotate-6">
            <ChefHat className="size-5" aria-hidden="true" />
          </span>
          {/* Below 360px the name does not fit beside the theme toggle; keep it for screen readers. */}
          <span className="font-display text-xl font-semibold tracking-tight text-ink max-[360px]:sr-only">
            What&apos;s Cooking?
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/favorites"
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-ink shadow-sm ring-1 ring-ink/5 transition hover:bg-cream-deep dark:ring-line"
          >
            <Heart
              className={`size-4 ${count > 0 ? 'fill-paprika-500 text-paprika-500' : 'text-ink-soft'}`}
              aria-hidden="true"
            />
            <span aria-live="polite" aria-atomic="true">
              <span className="tabular-nums">{count}</span>{' '}
              <span className="sr-only">{count === 1 ? 'favorite recipe' : 'favorite recipes'}</span>
            </span>
          </Link>
        </div>
      </div>
    </header>
  )
}
