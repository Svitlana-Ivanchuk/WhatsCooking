import type { Meal } from '../types/meal'
import { FavoriteButton } from './FavoriteButton'
import { MealImage } from './MealImage'
import { MealTags } from './MealTags'

interface RecipeCardProps {
  meal: Meal
  /** `opener` gets focus back when the modal closes. */
  onOpen: (meal: Meal, opener: HTMLElement) => void
}

export function RecipeCard({ meal, onOpen }: RecipeCardProps) {
  return (
    <article className="group/card relative flex w-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-ink/5 transition duration-300 outline-offset-4 has-[h3_button:focus-visible]:outline-2 has-[h3_button:focus-visible]:outline-paprika-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10 dark:ring-line dark:hover:shadow-black/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="aspect-4/3 overflow-hidden bg-cream-deep">
        <MealImage
          src={meal.thumbnail}
          alt={meal.name}
          className="size-full transition-transform duration-500 group-hover/card:scale-105 motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-display text-xl leading-snug font-semibold text-ink">
          {/* The ::after layer stretches the button over the whole card, so a click anywhere opens the recipe. */}
          <button
            type="button"
            onClick={(event) => onOpen(meal, event.currentTarget)}
            aria-haspopup="dialog"
            className="block w-full cursor-pointer text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {/* The clamp sits on a span: a button is an atomic inline box, so a clamp on the h3 cannot cut it. */}
            <span className="line-clamp-2">{meal.name}</span>
          </button>
        </h3>
        <div className="mt-auto">
          <MealTags category={meal.category} area={meal.area} />
        </div>
      </div>
      {/* Above the stretched button: the heart only toggles the favorite. */}
      <div className="absolute top-3 right-3 z-10">
        <FavoriteButton mealId={meal.id} mealName={meal.name} />
      </div>
    </article>
  )
}
