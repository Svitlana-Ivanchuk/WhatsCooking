import { CirclePlay, ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Meal } from '../types/meal'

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

/** Links to the video and the original recipe. Shows only the ones the recipe has, and nothing without any. */
export function RecipeLinks({ meal, className = '' }: { meal: Meal; className?: string }) {
  if (!meal.videoUrl && !meal.sourceUrl) return null

  return (
    <div className={`flex flex-wrap gap-x-6 gap-y-2 ${className}`}>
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
  )
}
