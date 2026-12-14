import { Heart } from 'lucide-react'
import { useFavorites } from '../favorites/favoritesContext'

interface FavoriteButtonProps {
  mealId: string
  mealName: string
  /** "overlay" sits on a photo; "pill" shows a text label next to the icon. */
  variant?: 'overlay' | 'pill'
}

export function FavoriteButton({ mealId, mealName, variant = 'overlay' }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorites()
  const active = isFavorite(mealId)
  const label = active ? `Remove ${mealName} from favorites` : `Add ${mealName} to favorites`

  const icon = (
    <Heart
      aria-hidden="true"
      className={`size-5 transition-transform duration-200 group-active:scale-90 ${
        active ? 'fill-paprika-500 text-paprika-500' : 'text-ink'
      }`}
    />
  )

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={() => toggleFavorite(mealId)}
        aria-pressed={active}
        aria-label={label}
        className={`group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ring-1 transition-colors ${
          active
            ? 'bg-paprika-50 text-paprika-700 ring-paprika-100 hover:bg-paprika-100'
            : 'bg-surface text-ink ring-ink/10 hover:bg-cream-deep dark:ring-line'
        }`}
      >
        {icon}
        <span aria-hidden="true">{active ? 'Saved to favorites' : 'Add to favorites'}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(mealId)}
      aria-pressed={active}
      aria-label={label}
      title={active ? 'Remove from favorites' : 'Add to favorites'}
      className="group grid size-10 place-items-center rounded-full bg-surface/90 shadow-md backdrop-blur transition hover:scale-105 hover:bg-surface dark:hover:bg-field"
    >
      {icon}
    </button>
  )
}
