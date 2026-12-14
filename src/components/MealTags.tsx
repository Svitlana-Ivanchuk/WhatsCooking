import { Globe, MapPin, Tag } from 'lucide-react'

interface MealTagsProps {
  category?: string
  area?: string
  /** Shown only when it differs from the cuisine (for example "Argentina" twice). */
  country?: string
}

/** Category, cuisine and country chips. A missing value hides its chip; nothing renders if all are missing. */
export function MealTags({ category, area, country }: MealTagsProps) {
  const visibleCountry = country && country !== area ? country : undefined
  if (!category && !area && !visibleCountry) return null

  return (
    <ul className="flex flex-wrap gap-2 text-xs font-medium" aria-label="Recipe details">
      {category && (
        <li className="inline-flex items-center gap-1 rounded-full bg-paprika-50 px-2.5 py-1 text-paprika-700">
          <Tag className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Category: </span>
          {category}
        </li>
      )}
      {area && (
        <li className="inline-flex items-center gap-1 rounded-full bg-basil-50 px-2.5 py-1 text-basil-700">
          <Globe className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Cuisine: </span>
          {area}
        </li>
      )}
      {visibleCountry && (
        <li className="inline-flex items-center gap-1 rounded-full bg-cream-deep px-2.5 py-1 text-ink">
          <MapPin className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Country: </span>
          {visibleCountry}
        </li>
      )}
    </ul>
  )
}
