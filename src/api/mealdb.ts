import type { Meal, RawMeal } from '../types/meal'

export const BASE_URL = 'https://www.themealdb.com/api/json/v1/1/'

export const UNTITLED_RECIPE = 'Untitled recipe'

interface MealsResponse {
  meals?: unknown
}

async function fetchJson(path: string, signal?: AbortSignal): Promise<MealsResponse> {
  const response = await fetch(BASE_URL + path, { signal })
  if (!response.ok) {
    throw new Error(`TheMealDB request failed with HTTP ${response.status}`)
  }
  const data: unknown = await response.json()
  if (typeof data !== 'object' || data === null) {
    throw new Error('TheMealDB returned an unexpected response')
  }
  return data as MealsResponse
}

function cleanString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/** Converts an API meal to a Meal. Returns null when the entry has no id. */
export function normalizeMeal(raw: unknown): Meal | null {
  if (typeof raw !== 'object' || raw === null) return null
  const meal = raw as RawMeal
  const id = cleanString(meal.idMeal)
  if (!id) return null
  return {
    id,
    name: cleanString(meal.strMeal) ?? UNTITLED_RECIPE,
    thumbnail: cleanString(meal.strMealThumb),
    category: cleanString(meal.strCategory),
    area: cleanString(meal.strArea),
    instructions: cleanString(meal.strInstructions),
  }
}

function normalizeMeals(meals: unknown): Meal[] {
  // TheMealDB returns `meals: null` when nothing matches.
  if (!Array.isArray(meals)) return []
  return meals.map(normalizeMeal).filter((meal): meal is Meal => meal !== null)
}

/** search.php?s= — an empty query returns the initial catalog. */
export async function searchMeals(query: string, signal?: AbortSignal): Promise<Meal[]> {
  const data = await fetchJson(`search.php?s=${encodeURIComponent(query.trim())}`, signal)
  return normalizeMeals(data.meals)
}

/** lookup.php?i= — returns null when the recipe does not exist. */
export async function getMealById(id: string, signal?: AbortSignal): Promise<Meal | null> {
  const data = await fetchJson(`lookup.php?i=${encodeURIComponent(id)}`, signal)
  return normalizeMeals(data.meals)[0] ?? null
}
