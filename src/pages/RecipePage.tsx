import { ArrowLeft } from 'lucide-react'
import type { MouseEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { getMealById } from '../api/mealdb'
import { FavoriteButton } from '../components/FavoriteButton'
import { MealImage } from '../components/MealImage'
import { MealTags } from '../components/MealTags'
import { RecipeIngredients } from '../components/RecipeIngredients'
import { RecipeLinks } from '../components/RecipeLinks'
import { ErrorState, NotFoundMessage } from '../components/StatusStates'
import { useAsync } from '../hooks/useAsync'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import type { Meal } from '../types/meal'

function BackLink() {
  const navigate = useNavigate()
  const location = useLocation()
  // "default" means this page was opened directly, so there is no in-app page to go back to.
  const hasHistory = location.key !== 'default'

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!hasHistory) return
    event.preventDefault()
    void navigate(-1)
  }

  return (
    <Link
      to="/"
      onClick={handleClick}
      className="inline-flex items-center gap-2 rounded-full py-1 text-sm font-semibold text-ink-soft transition hover:text-paprika-600"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to recipes
    </Link>
  )
}

function RecipeSkeleton() {
  return (
    <div role="status" aria-live="polite" className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <span className="sr-only">Loading recipe…</span>
      <div aria-hidden="true" className="aspect-square animate-pulse rounded-3xl bg-cream-deep" />
      <div aria-hidden="true" className="space-y-4 py-4">
        <div className="h-10 w-3/4 animate-pulse rounded-full bg-cream-deep" />
        <div className="flex gap-2">
          <div className="h-6 w-24 animate-pulse rounded-full bg-cream-deep" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-cream-deep" />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-4 animate-pulse rounded-full bg-cream-deep" />
        ))}
      </div>
    </div>
  )
}

function RecipeDetails({ meal }: { meal: Meal }) {
  const paragraphs = (meal.instructions ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  return (
    // Wide screens: image, then ingredients on the left; title, then instructions on the right.
    // Rows: [title] [rest of image | instructions] [ingredients | instructions]. The image spans
    // rows 1-2 and the instructions rows 2-3, so neither column has a gap.
    // Narrow screens: one column in source order — image, title, ingredients, instructions.
    <article className="grid gap-8 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-12 lg:gap-y-10">
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
        <MealImage
          src={meal.thumbnail}
          alt={meal.name}
          loading="eager"
          className="aspect-square w-full rounded-3xl shadow-xl shadow-ink/10 dark:shadow-black/30"
        />
      </div>

      <div className="lg:col-start-2 lg:row-start-1">
        <h1 className="font-display text-4xl leading-tight font-semibold tracking-tight text-ink sm:text-5xl">
          {meal.name}
        </h1>
        <div className="mt-4">
          <MealTags category={meal.category} area={meal.area} />
        </div>
        <div className="mt-6">
          <FavoriteButton mealId={meal.id} mealName={meal.name} variant="pill" />
        </div>
        <RecipeLinks meal={meal} className="mt-4" />
      </div>

      {meal.ingredients.length > 0 && (
        <div className="lg:col-start-1 lg:row-start-3 lg:self-start">
          <RecipeIngredients ingredients={meal.ingredients} headingLevel="h2" headingId="ingredients-heading" />
        </div>
      )}

      <section
        aria-labelledby="instructions-heading"
        className="lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:self-start"
      >
        <h2 id="instructions-heading" className="font-display text-2xl font-semibold text-ink">
          Instructions
        </h2>
        {paragraphs.length > 0 ? (
          <div className="mt-4 space-y-4 text-base leading-relaxed text-ink/90">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-ink-soft">No instructions available.</p>
        )}
      </section>
    </article>
  )
}

export function RecipePage() {
  const { id = '' } = useParams()
  const { state, retry } = useAsync(`lookup:${id}`, (signal) => getMealById(id, signal))

  const meal = state.status === 'success' ? state.data : null
  useDocumentTitle(
    state.status === 'success' ? (meal?.name ?? 'Recipe not found') : undefined,
  )

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:px-8">
      <div className="mb-8">
        <BackLink />
      </div>

      {state.status === 'loading' && <RecipeSkeleton />}
      {state.status === 'error' && <ErrorState title="We couldn't load this recipe" onRetry={retry} />}
      {state.status === 'success' && meal && <RecipeDetails meal={meal} />}
      {state.status === 'success' && !meal && (
        <NotFoundMessage
          title="Recipe not found"
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-paprika-500 px-5 py-2.5 text-sm font-semibold text-on-accent shadow-sm transition hover:bg-paprika-600"
            >
              Browse recipes
            </Link>
          }
        >
          This recipe doesn&apos;t exist or is no longer available.
        </NotFoundMessage>
      )}
    </div>
  )
}
