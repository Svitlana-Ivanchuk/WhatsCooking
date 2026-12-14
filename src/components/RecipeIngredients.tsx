import type { Ingredient } from '../types/meal'

interface RecipeIngredientsProps {
  ingredients: Ingredient[]
  /** "h2" on the recipe page, "h3" inside the recipe modal. */
  headingLevel: 'h2' | 'h3'
  headingId: string
}

/** The ingredient list with measures. Renders nothing when there are no ingredients. */
export function RecipeIngredients({ ingredients, headingLevel: Heading, headingId }: RecipeIngredientsProps) {
  if (ingredients.length === 0) return null

  return (
    <section aria-labelledby={headingId}>
      <Heading id={headingId} className="font-display text-2xl font-semibold text-ink">
        Ingredients
      </Heading>
      <ul className="mt-4 divide-y divide-ink/5 dark:divide-line">
        {ingredients.map((ingredient, index) => (
          <li key={index} className="flex items-baseline justify-between gap-4 py-2">
            <span className="text-ink">{ingredient.name}</span>
            {ingredient.measure && (
              <span className="text-right text-sm text-ink-soft">{ingredient.measure}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
