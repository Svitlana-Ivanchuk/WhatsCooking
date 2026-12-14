import { UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'

interface MealImageProps {
  src?: string
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
}

/** Shows the meal photo, or a placeholder when the URL is missing or the image fails. */
export function MealImage({ src, alt, className = '', loading = 'lazy' }: MealImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={`${alt} (no photo available)`}
        className={`flex items-center justify-center bg-linear-to-br from-cream-deep to-paprika-50 text-paprika-500/60 ${className}`}
      >
        <UtensilsCrossed className="size-12" strokeWidth={1.5} aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`object-cover ${className}`}
    />
  )
}
