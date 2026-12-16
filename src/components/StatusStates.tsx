import { Heart, RotateCw, SearchX, TriangleAlert } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { RecipeGrid } from './RecipeGrid'

export function RecipeCardSkeleton({ ref }: { ref?: Ref<HTMLLIElement> }) {
  return (
    <li ref={ref} aria-hidden="true" className="overflow-hidden rounded-3xl bg-surface ring-1 ring-ink/5 dark:ring-line">
      <div className="aspect-4/3 animate-pulse bg-cream-deep" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-4/5 animate-pulse rounded-full bg-cream-deep" />
        <div className="h-5 w-1/2 animate-pulse rounded-full bg-cream-deep" />
        <div className="flex gap-2 pt-2">
          <div className="h-6 w-20 animate-pulse rounded-full bg-cream-deep" />
          <div className="h-6 w-16 animate-pulse rounded-full bg-cream-deep" />
        </div>
      </div>
    </li>
  )
}

export function LoadingState({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading recipes…</span>
      <RecipeGrid>
        {Array.from({ length: count }, (_, index) => (
          <RecipeCardSkeleton key={index} />
        ))}
      </RecipeGrid>
    </div>
  )
}

interface MessageProps {
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
  role?: 'alert' | 'status'
}

function Message({ icon, title, children, action, role }: MessageProps) {
  return (
    <div role={role} className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <div className="mb-5 grid size-16 place-items-center rounded-full bg-surface text-paprika-500 shadow-sm ring-1 ring-ink/5 dark:ring-line">
        {icon}
      </div>
      <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
      {children && <p className="mt-2 text-ink-soft">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function PrimaryButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full bg-paprika-500 px-5 py-2.5 text-sm font-semibold text-on-accent shadow-sm transition hover:bg-paprika-600"
    >
      {children}
    </button>
  )
}

export function EmptyState({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <Message
      role="status"
      icon={<SearchX className="size-7" aria-hidden="true" />}
      title="No recipes found. Try another search."
      action={<PrimaryButton onClick={onClear}>Clear search</PrimaryButton>}
    >
      Nothing matched “{query}”.
    </Message>
  )
}

export function NoFavoritesState() {
  return (
    <Message
      role="status"
      icon={<Heart className="size-7" aria-hidden="true" />}
      title="You have no favorite recipes yet"
    />
  )
}

export function ErrorState({
  title = "We couldn't load recipes",
  onRetry,
}: {
  title?: string
  onRetry: () => void
}) {
  return (
    <Message
      role="alert"
      icon={<TriangleAlert className="size-7" aria-hidden="true" />}
      title={title}
      action={
        <PrimaryButton onClick={onRetry}>
          <RotateCw className="size-4" aria-hidden="true" />
          Try again
        </PrimaryButton>
      }
    >
      Something went wrong while talking to TheMealDB. Check your connection and try again.
    </Message>
  )
}

export function NotFoundMessage({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  return (
    <Message icon={<SearchX className="size-7" aria-hidden="true" />} title={title} action={action}>
      {children}
    </Message>
  )
}
