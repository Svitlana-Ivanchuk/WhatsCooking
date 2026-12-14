/** A meal as TheMealDB returns it. Any field can be missing, null or empty. */
export interface RawMeal {
  idMeal?: string | null
  strMeal?: string | null
  strMealThumb?: string | null
  strCategory?: string | null
  strArea?: string | null
  strCountry?: string | null
  strInstructions?: string | null
  strYoutube?: string | null
  strSource?: string | null
  // strIngredient1..20 and strMeasure1..20
  [key: string]: unknown
}

/** One filled ingredient row. The measure is missing when the API gives none. */
export interface Ingredient {
  name: string
  measure?: string
}

/** A meal after normalization: optional fields are either a non-empty string or undefined. */
export interface Meal {
  id: string
  name: string
  thumbnail?: string
  category?: string
  area?: string
  country?: string
  instructions?: string
  /** Only rows with a name; may be empty. */
  ingredients: Ingredient[]
  /** An http(s) URL, or undefined. */
  videoUrl?: string
  /** An http(s) URL, or undefined. */
  sourceUrl?: string
}
