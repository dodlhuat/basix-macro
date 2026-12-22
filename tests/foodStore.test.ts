import { db, makeFood, resetState } from './helpers/db'
import { beforeEach, describe, expect, it } from 'vitest'
import { useFoodStore } from '../app/stores/food'

beforeEach(async () => {
  await resetState()
  await db.food_items.bulkAdd([
    makeFood({ id: 'oats', brand: 'Kölln', last_used_at: '2026-03-01T00:00:00.000Z' }),
    makeFood({ id: 'apple', name: 'Apfel', is_favorite: true, barcode: '123', last_used_at: '2026-03-05T00:00:00.000Z' }),
    makeFood({ id: 'deleted', name: 'Apfel alt', is_favorite: true, barcode: '999', last_used_at: '2026-03-06T00:00:00.000Z', deleted_at: '2026-03-06' }),
    makeFood({ id: 'quick', name: 'Apfel schnell', is_favorite: true, source: 'quick_add', last_used_at: '2026-03-07T00:00:00.000Z' }),
  ])
})

describe('food store', () => {
  it('never lists deleted or quick-add foods', async () => {
    const store = useFoodStore()
    const ids = () => store.items.map(f => f.id)
    await store.loadAll()
    expect(ids()).toEqual(['apple', 'oats'])
    await store.loadFavorites()
    expect(ids()).toEqual(['apple'])
    await store.loadRecent()
    expect(ids()).toEqual(['apple', 'oats'])
    await store.search('apfel')
    expect(ids()).toEqual(['apple'])
  })

  it('searches names and brands, and returns to the active filter when cleared', async () => {
    const store = useFoodStore()
    await store.search('KÖLLN')
    expect(store.items.map(f => f.id)).toEqual(['oats'])
    store.activeFilter = 'favorites'
    await store.search(' ')
    expect(store.items.map(f => f.id)).toEqual(['apple'])
  })

  it('finds active foods by barcode', async () => {
    const store = useFoodStore()
    expect((await store.findByBarcode('123'))?.id).toBe('apple')
    expect(await store.findByBarcode('999')).toBeUndefined()
  })

  it('queues every change for sync', async () => {
    const store = useFoodStore()
    await store.loadAll()
    await store.toggleFavorite('oats')
    await store.updateItem('apple', { name: 'Birne' })
    expect(await db.food_items.get('oats')).toMatchObject({ is_favorite: true, sync_status: 'dirty' })
    expect(await db.food_items.get('apple')).toMatchObject({ name: 'Birne', sync_status: 'dirty' })
    expect(store.items.find(f => f.id === 'apple')!.name).toBe('Birne')

    await store.deleteItem('apple')
    expect(store.items.map(f => f.id)).toEqual(['oats'])
    expect((await db.food_items.get('apple'))!.deleted_at).toBeTruthy()
  })
})

describe('correcting a food from another source', () => {
  it.each(['openfoodfacts', 'global'] as const)('makes a food from %s the user\'s own', async (source) => {
    await db.food_items.add(makeFood({ id: 'f', source, calories_per_100g: 0 }))
    await useFoodStore().updateItem('f', { calories_per_100g: 250 })
    expect(await db.food_items.get('f')).toMatchObject({ source: 'manual', calories_per_100g: 250, sync_status: 'dirty' })
  })

  it('leaves the source alone when only the name changes', async () => {
    const food = makeFood({ id: 'f', source: 'openfoodfacts' })
    await db.food_items.add(food)
    await useFoodStore().updateItem('f', { name: 'Mein Müsli', calories_per_100g: food.calories_per_100g, fiber_per_100g: food.fiber_per_100g })
    expect(await db.food_items.get('f')).toMatchObject({ source: 'openfoodfacts', name: 'Mein Müsli' })
  })
})
