import type { FoodItem } from '../../db'
import type { OFFProduct } from './useOpenFoodFacts'
import { mapGlobalFoodToFoodItem, mergeSearchResults, type GlobalFoodResult } from './useGlobalFoodSearch'

/** A hit from the community database or Open Food Facts that is not stored on this device yet. */
export interface OnlineFood {
  key: string
  name: string
  brand?: string
  barcode?: string
  calories_per_100g: number
  data: ReturnType<typeof mapGlobalFoodToFoodItem>
}

const LOCAL_DELAY_MS = 300
const COMMUNITY_DELAY_MS = 400
const OFF_DELAY_MS = 700

function toOnlineFood(key: string, data: OnlineFood['data']): OnlineFood {
  return { key, name: data.name, brand: data.brand, barcode: data.barcode, calories_per_100g: data.calories_per_100g, data }
}

/**
 * Food search for every place that picks a food: own foods (via foodStore.items), community
 * foods (logged in only) and Open Food Facts, without duplicates.
 *
 * @param showDefault Loads what the page lists without a query, e.g. the recent foods.
 */
export function useFoodSearch(showDefault: () => Promise<unknown>) {
  const foodStore = useFoodStore()
  const { searchProducts, mapToFoodItem } = useOpenFoodFacts()
  const { searchGlobalFoods } = useGlobalFoodSearch()

  const query = ref('')
  const communityHits = ref<OnlineFood[]>([])
  const offHits = ref<OnlineFood[]>([])
  const isLocalLoading = ref(false)
  const isCommunityLoading = ref(false)
  const isOffLoading = ref(false)
  /** An online source could not be reached, so there may be more results than shown. */
  const onlineFailed = ref(false)

  /** The list without a query is on its way: "nothing here" cannot be said yet. */
  const { isLoading: isDefaultLoading, track } = useLoading()
  const loadDefault = () => track(showDefault)

  let timers: ReturnType<typeof setTimeout>[] = []
  let searchId = 0

  const hasQuery = computed(() => query.value.trim() !== '')
  const merged = computed(() => mergeSearchResults(foodStore.items, communityHits.value, offHits.value))
  const community = computed(() => (hasQuery.value ? merged.value.global : []))
  const openFoodFacts = computed(() => (hasQuery.value ? merged.value.off : []))
  const isOnlineLoading = computed(() => isCommunityLoading.value || isOffLoading.value)
  /** Every source has answered and there is nothing to show. */
  const isEmpty = computed(() =>
    hasQuery.value && !isLocalLoading.value && !isOnlineLoading.value
    && !foodStore.items.length && !community.value.length && !openFoodFacts.value.length,
  )

  /** Stops everything in flight; late answers of an earlier search are ignored. */
  function cancel(): number {
    timers.forEach(clearTimeout)
    timers = []
    communityHits.value = []
    offHits.value = []
    isLocalLoading.value = false
    isCommunityLoading.value = false
    isOffLoading.value = false
    onlineFailed.value = false
    return ++searchId
  }

  function runOnline<T>(id: number, search: () => Promise<T[] | null>, loading: Ref<boolean>, apply: (hits: T[]) => void) {
    return async () => {
      const hits = await search()
      if (id !== searchId) return
      if (hits) apply(hits)
      else onlineFailed.value = true
      loading.value = false
    }
  }

  /** Call on every input; searches after a short pause. */
  function search(): void {
    const id = cancel()
    const q = query.value.trim()

    if (!q) {
      // The items are still those of the search until then, possibly none.
      isDefaultLoading.value = true
      timers.push(setTimeout(() => void loadDefault(), LOCAL_DELAY_MS))
      return
    }

    isLocalLoading.value = true
    timers.push(setTimeout(async () => {
      await foodStore.search(q)
      if (id === searchId) isLocalLoading.value = false
    }, LOCAL_DELAY_MS))

    isOffLoading.value = true
    timers.push(setTimeout(runOnline<OFFProduct>(id, () => searchProducts(q), isOffLoading, (hits) => {
      offHits.value = hits.map((hit, i) => toOnlineFood(`off:${hit.code || i}`, mapToFoodItem(hit)))
    }), OFF_DELAY_MS))

    if (useAuthStore().isAuthenticated) {
      isCommunityLoading.value = true
      timers.push(setTimeout(runOnline<GlobalFoodResult>(id, () => searchGlobalFoods(q), isCommunityLoading, (hits) => {
        communityHits.value = hits.map(hit => toOnlineFood(`community:${hit.id}`, mapGlobalFoodToFoodItem(hit)))
      }), COMMUNITY_DELAY_MS))
    }
  }

  /** Empties the search and shows the default list again. */
  async function clear(): Promise<void> {
    query.value = ''
    cancel()
    await loadDefault()
  }

  /** Stores an online hit on this device, or returns the food already stored for its barcode. */
  async function saveOnlineFood(hit: OnlineFood): Promise<FoodItem> {
    const existing = hit.barcode ? await foodStore.findByBarcode(hit.barcode) : undefined
    if (existing) return existing
    const id = await foodStore.addItem(hit.data)
    const { db } = await import('../../db')
    return (await db.food_items.get(id))!
  }

  onScopeDispose(cancel)

  return {
    query, hasQuery, community, openFoodFacts,
    isLocalLoading, isOnlineLoading, isDefaultLoading, onlineFailed, isEmpty,
    search, clear, loadDefault, saveOnlineFood,
  }
}
