import { beforeEach, describe, expect, it, vi } from 'vitest'

const BASE = 'https://www.themealdb.com/api/json/v1/1/'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const catalog = { meals: [{ idMeal: '1', strMeal: 'Flan' }] }

let fetchMock: ReturnType<typeof vi.fn>

// The module keeps the initial catalog in memory: load a fresh copy for every test.
async function loadApi() {
  vi.resetModules()
  return import('./mealdb')
}

beforeEach(() => {
  fetchMock = vi.fn(async () => jsonResponse(catalog))
  vi.stubGlobal('fetch', fetchMock)
})

function requestedUrls(): string[] {
  return fetchMock.mock.calls.map(([url]) => String(url))
}

describe('searchMeals', () => {
  it('URL-encodes the query and trims surrounding spaces', async () => {
    const { searchMeals } = await loadApi()
    await searchMeals('  mac & cheese?#  ')
    expect(requestedUrls()).toEqual([`${BASE}search.php?s=mac%20%26%20cheese%3F%23`])
  })

  it('loads the initial catalog once and then serves it from memory', async () => {
    const { searchMeals } = await loadApi()
    const first = await searchMeals('')
    const second = await searchMeals('')
    const spaces = await searchMeals('   ')

    expect(requestedUrls()).toEqual([`${BASE}search.php?s=`])
    expect(second).toEqual(first)
    expect(spaces).toEqual(first)
  })

  it('gives the cached catalog synchronously, only for an empty query', async () => {
    const { getCachedMeals, searchMeals } = await loadApi()
    expect(getCachedMeals('')).toBeUndefined()

    const catalogMeals = await searchMeals('')
    expect(getCachedMeals('')).toBe(catalogMeals)
    expect(getCachedMeals('   ')).toBe(catalogMeals)
    expect(getCachedMeals('beef')).toBeUndefined()
  })

  it('does not keep a failed catalog request, so a retry asks the API again', async () => {
    const { searchMeals } = await loadApi()
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(searchMeals('')).rejects.toThrow('Failed to fetch')
    await expect(searchMeals('')).resolves.toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not keep an empty catalog, so the next empty query asks the API again', async () => {
    const { getCachedMeals, searchMeals } = await loadApi()
    fetchMock.mockResolvedValueOnce(jsonResponse({ meals: null }))

    await expect(searchMeals('')).resolves.toEqual([])
    expect(getCachedMeals('')).toBeUndefined()
    await expect(searchMeals('')).resolves.toHaveLength(1)
    expect(requestedUrls()).toEqual([`${BASE}search.php?s=`, `${BASE}search.php?s=`])
  })

  it('always asks the API for a non-empty query', async () => {
    const { searchMeals } = await loadApi()
    await searchMeals('beef')
    await searchMeals('beef')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('throws on an HTTP error', async () => {
    const { searchMeals } = await loadApi()
    fetchMock.mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
    await expect(searchMeals('beef')).rejects.toThrow('HTTP 503')
  })

  it('returns an empty list when nothing matches', async () => {
    const { searchMeals } = await loadApi()
    fetchMock.mockResolvedValueOnce(jsonResponse({ meals: null }))
    await expect(searchMeals('xyznonexistent123')).resolves.toEqual([])
  })
})

describe('normalizeMeal', () => {
  it('turns missing and blank fields into undefined', async () => {
    const { normalizeMeal, UNTITLED_RECIPE } = await loadApi()
    expect(
      normalizeMeal({ idMeal: ' 7 ', strMeal: '', strMealThumb: null, strCategory: '  ', strArea: 'Thai ' }),
    ).toEqual({
      id: '7',
      name: UNTITLED_RECIPE,
      thumbnail: undefined,
      category: undefined,
      area: 'Thai',
      instructions: undefined,
      ingredients: [],
    })
  })

  it('keeps only filled ingredient rows, with trimmed measures', async () => {
    const { normalizeMeal } = await loadApi()
    const meal = normalizeMeal({
      idMeal: '1',
      strIngredient1: ' Eggs ',
      strMeasure1: ' 4 ',
      strIngredient2: 'Salt',
      strMeasure2: ' ',
      strIngredient3: '',
      strMeasure3: '1 cup', // a measure without an ingredient
      strIngredient4: ' ',
      strMeasure4: null,
      strIngredient5: null,
      strIngredient20: 'Sugar',
      strMeasure20: '100g',
    })
    expect(meal?.ingredients).toEqual([
      { name: 'Eggs', measure: '4' },
      { name: 'Salt' },
      { name: 'Sugar', measure: '100g' },
    ])
  })

  it('reads the country, and keeps only http(s) video and source links', async () => {
    const { normalizeMeal } = await loadApi()
    expect(
      normalizeMeal({
        idMeal: '1',
        strCountry: ' Aruba ',
        strYoutube: 'https://www.youtube.com/watch?v=abc',
        strSource: 'http://example.com/flan',
      }),
    ).toMatchObject({
      country: 'Aruba',
      videoUrl: 'https://www.youtube.com/watch?v=abc',
      sourceUrl: 'http://example.com/flan',
    })

    for (const bad of ['', '  ', null, 'javascript:alert(1)', 'not a url', 'ftp://example.com/x']) {
      const meal = normalizeMeal({ idMeal: '1', strYoutube: bad, strSource: bad })
      expect(meal?.videoUrl).toBeUndefined()
      expect(meal?.sourceUrl).toBeUndefined()
    }
  })

  it('drops entries without an id', async () => {
    const { normalizeMeal } = await loadApi()
    expect(normalizeMeal({ strMeal: 'No id' })).toBeNull()
    expect(normalizeMeal(null)).toBeNull()
  })
})
