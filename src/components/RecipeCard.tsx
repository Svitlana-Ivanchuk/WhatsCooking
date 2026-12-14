import { Link } from 'react-router'
import type { Meal } from '../types/meal'
import { FavoriteButton } from './FavoriteButton'
import { MealImage } from './MealImage'
import { MealTags } from './MealTags'

export function RecipeCard({ meal }: { meal: Meal }) {
  return (
    <article className="group/card relative flex w-full flex-col overflow-hidden rounded-3xl bg-surface shadow-sm ring-1 ring-ink/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10 dark:ring-line dark:hover:shadow-black/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <Link
        to={`/recipe/${encodeURIComponent(meal.id)}`}
        className="flex flex-1 flex-col rounded-3xl focus-visible:outline-offset-4"
      >
        <div className="aspect-4/3 overflow-hidden bg-cream-deep">
          <MealImage
            src={meal.thumbnail}
            alt={meal.name}
            className="size-full transition-transform duration-500 group-hover/card:scale-105 motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
          />
        </div>
        <div className="flex flex-1 flex-col gap-3 p-5">
          <h3 className="line-clamp-2 font-display text-xl leading-snug font-semibold text-ink">
            {meal.name}
          </h3>
          <div className="mt-auto">
            <MealTags category={meal.category} area={meal.area} />
          </div>
        </div>
      </Link>
      <div className="absolute top-3 right-3">
        <FavoriteButton mealId={meal.id} mealName={meal.name} />
      </div>
    </article>
  )
}
