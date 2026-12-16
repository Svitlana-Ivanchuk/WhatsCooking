import { ArrowUpRight, CirclePlay, ExternalLink, X } from 'lucide-react'
import { useEffect, useId, useRef, type MouseEvent, type ReactNode, type RefObject, type SyntheticEvent } from 'react'
import { Link } from 'react-router'
import { useScrollLock } from '../hooks/useScrollLock'
import type { Meal } from '../types/meal'
import { FavoriteButton } from './FavoriteButton'
import { MealImage } from './MealImage'
import { MealTags } from './MealTags'
import { RecipeIngredients } from './RecipeIngredients'

function toParagraphs(text?: string): string[] {
  return (text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

function OutboundLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-paprika-700 underline decoration-paprika-500/40 underline-offset-4 hover:decoration-paprika-500"
    >
      {icon}
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

interface RecipeModalProps {
  meal: Meal
  onClose: () => void
  /**
   * Gets focus back on close. Pass it explicitly: Safari and Firefox on macOS do not focus
   * a button on mouse click, so document.activeElement is <body> there. Falls back to activeElement.
   */
  opener?: HTMLElement | null
  /** Gets focus on close when `opener` is no longer on the page: a width change can replace the cards. */
  fallbackFocus?: RefObject<HTMLElement | null>
  /** Called just before the link to the recipe page is followed in this tab. */
  onOpenRecipePage?: (meal: Meal) => void
}

/**
 * Recipe details over the catalog, in a native modal <dialog>: focus stays inside and the page behind is inert.
 * Closes with the X button, Esc, or a click on the dimmed backdrop. Shows only fields that have data.
 */
export function RecipeModal({ meal, onClose, opener, fallbackFocus, onOpenRecipePage }: RecipeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressStartedOnBackdrop = useRef(false)
  const titleId = useId()
  const ingredientsId = useId()
  const instructionsId = useId()
  useScrollLock()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const returnTo = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    const fallback = fallbackFocus?.current
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
      // Back to the card that opened the modal. When the whole page changed, the fallback is gone too.
      const target = [returnTo, fallback].find((element) => element?.isConnected)
      target?.focus({ preventScroll: true })
    }
  }, [opener, fallbackFocus])

  // Esc: keep the dialog open until React unmounts it, so state and DOM agree.
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    onClose()
  }

  // The browser can close the dialog without a cancel event we can stop (Android back gesture,
  // repeated Esc). Tell the parent, or it would keep the page locked for a closed dialog.
  // A close event while the dialog is open again comes from our own effect cleanup under
  // StrictMode (close, then showModal at once): ignore it.
  const handleNativeClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (!event.currentTarget.open) onClose()
  }

  // The content fills the dialog, so only a press on the backdrop has the dialog itself as target.
  // A press must start there too: selecting text inside and releasing outside does not close.
  const handleMouseDown = (event: MouseEvent<HTMLDialogElement>) => {
    pressStartedOnBackdrop.current = event.target === event.currentTarget
  }
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (pressStartedOnBackdrop.current && event.target === event.currentTarget) onClose()
    pressStartedOnBackdrop.current = false
  }

  const handleRecipePageClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // With a modifier key the link opens in a new tab and the catalog stays.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    onOpenRecipePage?.(meal)
  }

  const paragraphs = toParagraphs(meal.instructions)
  const hasLinks = Boolean(meal.videoUrl || meal.sourceUrl)
  const hasBody = meal.ingredients.length > 0 || paragraphs.length > 0

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className="m-auto max-h-[90dvh] w-[min(100%-2rem,60rem)] max-w-none overflow-hidden rounded-3xl border-0 bg-surface p-0 text-ink shadow-2xl ring-1 ring-ink/5 backdrop:bg-black/60 backdrop:backdrop-blur-sm dark:ring-line"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close recipe"
        title="Close"
        className="absolute top-3 right-3 z-10 mx-3 my-1 grid size-10 place-items-center rounded-full bg-surface/90 text-ink shadow-md backdrop-blur transition hover:scale-105 hover:bg-surface dark:hover:bg-field"
      >
        <X className="size-5" aria-hidden="true" />
      </button>

      <div className="max-h-[90dvh] overflow-y-auto overscroll-contain">
        <div className="grid md:grid-cols-[2fr_3fr]">
          <MealImage
            src={meal.thumbnail}
            alt={meal.name}
            loading="eager"
            className="aspect-4/3 w-full md:aspect-square"
          />

          <div className="flex flex-col gap-4 p-6 sm:p-8">
            <h2 id={titleId} className="pr-10 font-display text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-4xl">
              {meal.name}
            </h2>
            <MealTags category={meal.category} area={meal.area} country={meal.country} />
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <FavoriteButton mealId={meal.id} mealName={meal.name} variant="pill" />
              <Link
                to={`/recipe/${encodeURIComponent(meal.id)}`}
                onClick={handleRecipePageClick}
                className="inline-flex items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-ink/10 transition-colors hover:bg-cream-deep dark:ring-line"
              >
                Open recipe page
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            {hasLinks && (
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {meal.videoUrl && (
                  <OutboundLink href={meal.videoUrl} icon={<CirclePlay className="size-4" aria-hidden="true" />}>
                    Watch video
                  </OutboundLink>
                )}
                {meal.sourceUrl && (
                  <OutboundLink href={meal.sourceUrl} icon={<ExternalLink className="size-4" aria-hidden="true" />}>
                    Original recipe
                  </OutboundLink>
                )}
              </div>
            )}
          </div>
        </div>

        {hasBody && (
          <div className="grid gap-8 border-t border-ink/5 p-6 sm:p-8 md:grid-cols-[2fr_3fr] dark:border-line">
            <RecipeIngredients ingredients={meal.ingredients} headingLevel="h3" headingId={ingredientsId} />
            {paragraphs.length > 0 && (
              <section aria-labelledby={instructionsId} className={meal.ingredients.length > 0 ? '' : 'md:col-span-2'}>
                <h3 id={instructionsId} className="font-display text-2xl font-semibold text-ink">
                  Instructions
                </h3>
                <div className="mt-4 space-y-4 text-base leading-relaxed text-ink/90">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}
