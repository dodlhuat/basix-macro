import { defineStore } from 'pinia'
import type { FoodItem } from '../../db'

const NUTRIENTS = [
  'calories_per_100g', 'protein_per_100g', 'carbs_per_100g', 'fat_per_100g', 'fiber_per_100g', 'sugar_per_100g',
] as const

export const useFoodStore = defineStore('food', () => {
  const items = ref<FoodItem[]>([])
  const searchQuery = ref('')
  const activeFilter = ref<'all' | 'favorites' | 'recent'>('all')

  // ─── Load actions ─────────────────────────────────────────────────────────────

  // Quick-add creates a disposable, single-use FoodItem (source: 'quick_add')
  // just so the diary entry can reuse all the normal food_item_id machinery —
  // it's never meant to be browsed/reused like a real saved food, so every
  // list here excludes it.
  async function loadAll() {
    const { db } = await import('../../db')
    items.value = excludeDeleted(await db.food_items.orderBy('name').toArray())
      .filter(f => f.source !== 'quick_add')
  }

  async function loadFavorites(): Promise<void> {
    const { db } = await import('../../db')
    const all = await db.food_items.toArray()
    items.value = all
      .filter(f => f.is_favorite && !f.deleted_at && f.source !== 'quick_add')
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  async function loadRecent(): Promise<void> {
    const { db } = await import('../../db')
    items.value = await db.food_items
      .orderBy('last_used_at')
      .reverse()
      .filter(f => !f.deleted_at && f.source !== 'quick_add')
      .limit(30)
      .toArray()
  }

  // ─── Search ───────────────────────────────────────────────────────────────────

  async function search(query: string) {
    const { db } = await import('../../db')
    searchQuery.value = query
    if (!query.trim()) {
      // Revert to current filter on clear
      if (activeFilter.value === 'favorites') {
        await loadFavorites()
      } else if (activeFilter.value === 'recent') {
        await loadRecent()
      } else {
        items.value = excludeDeleted(await db.food_items.orderBy('name').toArray())
          .filter(f => f.source !== 'quick_add')
      }
      return
    }
    const lower = query.toLowerCase()
    items.value = await db.food_items
      .filter(
        f =>
          !f.deleted_at &&
          f.source !== 'quick_add' &&
          (f.name.toLowerCase().includes(lower) ||
            (f.brand ?? '').toLowerCase().includes(lower)),
      )
      .toArray()
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────────

  async function addItem(
    data: Omit<FoodItem, 'id' | 'created_at' | 'updated_at' | 'sync_status'>,
  ): Promise<string> {
    const { db } = await import('../../db')
    const now = new Date().toISOString()
    const id = crypto.randomUUID()
    await db.food_items.add({
      ...data,
      id,
      created_at: now,
      updated_at: now,
      sync_status: 'local',
    })
    return id
  }

  /**
   * Correcting the nutrition of a food from Open Food Facts or the community makes it the
   * user's own ('manual'), which is also what submits it to the community for review.
   */
  async function updateItem(id: string, changes: Partial<FoodItem>): Promise<void> {
    const { db } = await import('../../db')
    const item = await db.food_items.get(id)
    if (!item) return
    const isCorrection = item.source !== 'quick_add'
      && NUTRIENTS.some(key => key in changes && (changes[key] ?? null) !== (item[key] ?? null))
    const data: Partial<FoodItem> = isCorrection ? { ...changes, source: 'manual' } : changes
    const now = new Date().toISOString()
    await db.food_items.update(id, { ...data, updated_at: now, sync_status: 'dirty' })
    const idx = items.value.findIndex(f => f.id === id)
    if (idx !== -1) {
      items.value[idx] = {
        ...items.value[idx],
        ...data,
        updated_at: now,
        sync_status: 'dirty',
      } as FoodItem
    }
  }

  async function deleteItem(id: string): Promise<void> {
    const { db } = await import('../../db')
    const item = await db.food_items.get(id)
    if (!item) return
    const now = new Date().toISOString()
    await db.food_items.put(markDeleted(item, now))
    items.value = items.value.filter(f => f.id !== id)
  }

  async function findByBarcode(barcode: string): Promise<FoodItem | undefined> {
    const { db } = await import('../../db')
    return db.food_items.where('barcode').equals(barcode).filter(f => !f.deleted_at).first()
  }

  async function toggleFavorite(id: string): Promise<void> {
    const { db } = await import('../../db')
    const food = await db.food_items.get(id)
    if (!food) return
    const now = new Date().toISOString()
    const newFav = !food.is_favorite
    await db.food_items.update(id, {
      is_favorite: newFav,
      updated_at: now,
      sync_status: 'dirty',
    })
    const idx = items.value.findIndex(f => f.id === id)
    if (idx !== -1) {
      items.value[idx] = {
        ...items.value[idx],
        is_favorite: newFav,
        updated_at: now,
        sync_status: 'dirty',
      } as FoodItem
    }
  }

  return {
    items,
    searchQuery,
    activeFilter,
    loadAll,
    loadFavorites,
    loadRecent,
    search,
    addItem,
    updateItem,
    deleteItem,
    findByBarcode,
    toggleFavorite,
  }
})
