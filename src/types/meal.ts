/** A meal as TheMealDB returns it. Any field can be missing, null or empty. */
export interface RawMeal {
  idMeal?: string | null
  strMeal?: string | null
  strMealThumb?: string | null
  strCategory?: string | null
  strArea?: string | null
  strInstructions?: string | null
  [key: string]: unknown
}

/** A meal after normalization: optional fields are either a non-empty string or undefined. */
export interface Meal {
  id: string
  name: string
  thumbnail?: string
  category?: string
  area?: string
  instructions?: string
}
