import type { Ingredient, Meal, RawMeal } from '../types/meal'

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

/** Keeps only absolute http(s) URLs, so a link can never run a `javascript:` URL. */
function cleanUrl(value: unknown): string | undefined {
  const text = cleanString(value)
  if (!text) return undefined
  try {
    const url = new URL(text)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}

/** TheMealDB has 20 numbered ingredient slots; empty ones hold "", " " or null. */
const INGREDIENT_SLOTS = 20

function collectIngredients(meal: RawMeal): Ingredient[] {
  const ingredients: Ingredient[] = []
  for (let slot = 1; slot <= INGREDIENT_SLOTS; slot++) {
    const name = cleanString(meal[`strIngredient${slot}`])
    if (!name) continue // a measure without an ingredient says nothing
    const measure = cleanString(meal[`strMeasure${slot}`])
    ingredients.push(measure ? { name, measure } : { name })
  }
  return ingredients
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
    country: cleanString(meal.strCountry),
    instructions: cleanString(meal.strInstructions),
    ingredients: collectIngredients(meal),
    videoUrl: cleanUrl(meal.strYoutube),
    sourceUrl: cleanUrl(meal.strSource),
  }
}

function normalizeMeals(meals: unknown): Meal[] {
  // TheMealDB returns `meals: null` when nothing matches.
  if (!Array.isArray(meals)) return []
  return meals.map(normalizeMeal).filter((meal): meal is Meal => meal !== null)
}

// Every recipe loaded during this visit, so a list of ids (the favorites) asks only for the others.
const knownMeals = new Map<string, Meal>()

function remember(meals: Meal[]): Meal[] {
  for (const meal of meals) knownMeals.set(meal.id, meal)
  return meals
}

// The initial catalog does not change during a visit: load it once per page load,
// so clearing the search shows it again without an empty request to the API.
let initialCatalog: Meal[] | undefined

/** The result searchMeals would give at once from memory, or undefined if it needs the API. */
export function getCachedMeals(query: string): Meal[] | undefined {
  return query.trim() ? undefined : initialCatalog
}

/** search.php?s= — an empty query returns the initial catalog. */
export async function searchMeals(query: string, signal?: AbortSignal): Promise<Meal[]> {
  const trimmed = query.trim()
  if (!trimmed && initialCatalog) return initialCatalog
  const data = await fetchJson(`search.php?s=${encodeURIComponent(trimmed)}`, signal)
  const meals = remember(normalizeMeals(data.meals))
  // An empty catalog is a passing API problem: do not keep it, so clearing the search asks again.
  if (!trimmed && meals.length > 0) initialCatalog = meals
  return meals
}

/** lookup.php?i= — returns null when the recipe does not exist. */
export async function getMealById(id: string, signal?: AbortSignal): Promise<Meal | null> {
  const data = await fetchJson(`lookup.php?i=${encodeURIComponent(id)}`, signal)
  return remember(normalizeMeals(data.meals))[0] ?? null
}

/** A recipe already loaded during this visit, or undefined if it needs the API. */
export function getKnownMeal(id: string): Meal | undefined {
  return knownMeals.get(id)
}

/**
 * The recipes with these ids, in the same order; asks the API only for the ones not loaded yet.
 * A recipe that no longer exists becomes an untitled one, so a saved id can still be shown and removed.
 * Fails when any request fails, but only after all have ended: getKnownMeal then has the recipes that loaded.
 */
export async function getMealsByIds(ids: string[], signal?: AbortSignal): Promise<Meal[]> {
  const load = async (id: string): Promise<Meal> => {
    const meal = knownMeals.get(id) ?? (await getMealById(id, signal))
    if (meal) return meal
    const untitled: Meal = { id, name: UNTITLED_RECIPE, ingredients: [] }
    remember([untitled])
    return untitled
  }
  const results = await Promise.allSettled(ids.map(load))
  return results.map((result) => {
    if (result.status === 'rejected') throw result.reason
    return result.value
  })
}
