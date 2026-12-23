import { db, makeFood, resetState } from './helpers/db'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { effectScope, type EffectScope } from 'vue'
import { useFoodSearch } from '../app/composables/useFoodSearch'
import { useAuthStore } from '../app/stores/auth'
import { useFoodStore } from '../app/stores/food'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
mockNuxtImport('useApi', () => () => ({ get }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (k: string) => k, locale: { value: 'de' } }) }))

const off = (code: string, product_name: string) => ({ code, product_name, nutriments: { 'energy-kcal_100g': 100 } })
const community = (id: string, name: string, extra = {}) =>
  ({ id, name, calories_per_100g: 200, protein_per_100g: 1, carbs_per_100g: 1, fat_per_100g: 1, ...extra })

let scope: EffectScope
let showDefault: ReturnType<typeof vi.fn<() => Promise<void>>>

function setup() {
  showDefault = vi.fn(() => useFoodStore().loadRecent())
  scope = effectScope()
  return scope.run(() => useFoodSearch(showDefault))!
}

function answer(offHits: unknown[] | Error, communityHits: unknown[] | Error = []) {
  get.mockImplementation(async (path: string) => {
    const hits = path === '/food-search' ? offHits : communityHits
    if (hits instanceof Error) throw hits
    return path === '/food-search' ? { hits } : { data: hits }
  })
}

async function type(search: ReturnType<typeof useFoodSearch>, text: string) {
  search.query.value = text
  search.search()
  await vi.waitFor(() => {
    expect(search.isLocalLoading.value || search.isOnlineLoading.value).toBe(false)
  }, { timeout: 2000 })
}

beforeEach(async () => {
  await resetState()
  get.mockReset()
  await db.food_items.add(makeFood({ id: 'own', name: 'Müsli', barcode: '1' }))
  useAuthStore().token = 'token'
})
afterEach(() => scope.stop())

describe('useFoodSearch', () => {
  it('combines own, community and Open Food Facts hits without duplicates', async () => {
    answer([off('1', 'Müsli'), off('2', 'Müsli Schoko'), off('3', 'Müsli Nuss')], [community('c', 'Müsli Schoko', { barcode: '2' })])
    const search = setup()
    await type(search, 'müsli')

    expect(useFoodStore().items.map(f => f.id)).toEqual(['own'])
    expect(search.community.value.map(f => f.name)).toEqual(['Müsli Schoko'])
    expect(search.openFoodFacts.value.map(f => f.name)).toEqual(['Müsli Nuss'])
    expect(search.isEmpty.value).toBe(false)
  })

  it('asks the community database only when logged in', async () => {
    useAuthStore().token = null
    answer([])
    await type(setup(), 'müsli')
    expect(get.mock.calls.map(c => c[0])).toEqual(['/food-search'])
  })

  it('tells "nothing found" from "could not search online"', async () => {
    const search = setup()
    answer([])
    await type(search, 'xyz')
    expect(search.isEmpty.value).toBe(true)
    expect(search.onlineFailed.value).toBe(false)

    answer(new Error('offline'), new Error('offline'))
    await type(search, 'xyzz')
    expect(search.onlineFailed.value).toBe(true)
  })

  it('ignores a slow answer to an earlier search', async () => {
    let finishFirst!: (value: unknown) => void
    useAuthStore().token = null
    get.mockReturnValueOnce(new Promise((resolve) => { finishFirst = resolve }))
    const search = setup()
    search.query.value = 'alt'
    search.search()
    await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(1), { timeout: 2000 })

    answer([off('9', 'Neu')])
    await type(search, 'neu')
    finishFirst({ hits: [off('8', 'Alt')] })
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(search.openFoodFacts.value.map(f => f.name)).toEqual(['Neu'])
  })

  it('returns to the default list when cleared', async () => {
    answer([off('9', 'Neu')])
    const search = setup()
    await type(search, 'neu')
    await search.clear()
    expect(showDefault).toHaveBeenCalledTimes(1)
    expect(search.openFoodFacts.value).toEqual([])
    expect(search.isEmpty.value).toBe(false)
  })

  it('does not count as empty before the default list has loaded', async () => {
    const search = setup()
    expect(search.isDefaultLoading.value).toBe(true)
    await search.loadDefault()
    expect(search.isDefaultLoading.value).toBe(false)
  })

  it('is loading again as soon as the query is deleted', async () => {
    answer([])
    await db.food_items.update('own', { last_used_at: '2026-07-01T10:00:00.000Z' })
    const search = setup()
    await search.loadDefault()
    await type(search, 'nichts')
    expect(useFoodStore().items).toEqual([])

    search.query.value = ''
    search.search()
    expect(search.isDefaultLoading.value).toBe(true)
    await vi.waitFor(() => expect(search.isDefaultLoading.value).toBe(false), { timeout: 2000 })
    expect(useFoodStore().items.map(f => f.id)).toEqual(['own'])
  })

  it('stores an online hit once', async () => {
    answer([off('9', 'Neu')])
    const search = setup()
    await type(search, 'neu')
    const hit = search.openFoodFacts.value[0]!
    const first = await search.saveOnlineFood(hit)
    const second = await search.saveOnlineFood(hit)

    expect(first).toMatchObject({ name: 'Neu', source: 'openfoodfacts', sync_status: 'local' })
    expect(second.id).toBe(first.id)
    expect(await db.food_items.count()).toBe(2)
  })
})
