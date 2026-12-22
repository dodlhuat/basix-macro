import { db, makeEntry, makeFood, resetState } from './helpers/db'
import { beforeEach, describe, expect, it } from 'vitest'
import { useDiaryStore } from '../app/stores/diary'
import { toClipboardItem } from '../app/utils/mealClipboard'

const DAY = '2026-03-10'
const recipe = { id: 'recipe-1', name: 'Porridge', servings: 2, created_at: '', updated_at: '', sync_status: 'synced' as const }

beforeEach(resetState)

describe('loading a day', () => {
  it('shows only active entries of that day, with names and totals', async () => {
    await db.food_items.add(makeFood())
    await db.recipes.add(recipe)
    await db.diary_entries.bulkAdd([
      makeEntry(),
      makeEntry({ id: 'recipe', food_item_id: undefined, recipe_id: 'recipe-1', calories_total: 200 }),
      makeEntry({ id: 'unknown', food_item_id: 'gone', calories_total: 30 }),
      makeEntry({ id: 'deleted', deleted_at: DAY }),
      makeEntry({ id: 'other-day', date: '2026-03-11' }),
    ])
    const store = useDiaryStore()
    await store.loadForDate(DAY)

    expect(Object.fromEntries(store.entryDetails.map(e => [e.id, e.food_item_name]))).toEqual({
      'entry-1': 'Haferflocken', recipe: 'Porridge', unknown: 'Unbekanntes Lebensmittel',
    })
    expect(store.totalCalories).toBe(600)
  })
})

describe('paging quickly through the days', () => {
  it('shows the last day chosen, even if an earlier load finishes later', async () => {
    await db.diary_entries.bulkAdd([makeEntry({ id: 'slow', date: '2026-05-01' }), makeEntry({ id: 'fast', date: '2026-05-02' })])
    const store = useDiaryStore()
    // The first load has more to look up, so it ends after the second one.
    await db.diary_entries.bulkAdd(Array.from({ length: 200 }, (_, i) => makeEntry({ id: `s${i}`, date: '2026-05-01' })))
    await Promise.all([store.loadForDate('2026-05-01'), store.loadForDate('2026-05-02')])

    expect(store.entries.map(e => e.id)).toEqual(['fast'])
    expect(store.entryDetails.map(e => e.id)).toEqual(['fast'])
  })
})

describe('adding entries', () => {
  it('scales nutrition to the amount and queues entry and food for sync', async () => {
    const food = makeFood()
    await db.food_items.add(food)
    const store = useDiaryStore()
    await store.addEntry({ date: DAY, meal_type: 'lunch', food_item_id: food.id, amount_g: 50, food })

    expect(store.entries[0]).toMatchObject({
      calories_total: 185, protein_total_g: 6.5, carbs_total_g: 30, fat_total_g: 3.5, sync_status: 'local',
    })
    const stored = (await db.food_items.get(food.id))!
    expect(stored.sync_status).toBe('dirty')
    expect(stored.last_used_at).toBeTruthy()
  })

  it('logs a quick entry through its own disposable food', async () => {
    const store = useDiaryStore()
    await store.addQuickEntry({ date: DAY, meal_type: 'dinner', calories: 650, name: '  ' })

    expect(store.entryDetails[0]).toMatchObject({ calories_total: 650, is_quick_add: true, food_item_name: 'Schnelleintrag' })
  })

  it('multiplies recipe values by the servings', async () => {
    await db.recipes.add(recipe)
    const store = useDiaryStore()
    await store.addRecipeEntry({
      date: DAY, meal_type: 'breakfast', recipe_id: 'recipe-1', servings: 1.5,
      calories_per_serving: 200, protein_per_serving_g: 10, carbs_per_serving_g: 20, fat_per_serving_g: 4,
    })
    expect(store.entries[0]).toMatchObject({ servings: 1.5, calories_total: 300, protein_total_g: 15, fat_total_g: 6 })
  })
})

describe('water', () => {
  it('sums the day and ignores deleted entries', async () => {
    await db.water_entries.add({ id: 'gone', date: DAY, amount_ml: 1000, logged_at: '', created_at: '', updated_at: '', sync_status: 'synced', deleted_at: DAY })
    const store = useDiaryStore()
    await store.loadForDate(DAY)
    await store.addWater(250, DAY)
    await store.addWater(500, DAY)
    expect(store.totalWater).toBe(750)

    // Another day's water does not show up in the day on screen.
    await store.addWater(100, '2026-01-01')
    expect(store.totalWater).toBe(750)
  })
})

describe('editing entries', () => {
  it('rescales food entries by grams', async () => {
    await db.diary_entries.add(makeEntry())
    await useDiaryStore().updateEntryQuantity('entry-1', 200)
    expect(await db.diary_entries.get('entry-1')).toMatchObject({ amount_g: 200, servings: 1, calories_total: 740, sync_status: 'dirty' })
  })

  it('rescales recipe entries by servings', async () => {
    await db.diary_entries.add(makeEntry({ food_item_id: undefined, recipe_id: 'recipe-1', amount_g: 0, servings: 2, calories_total: 400 }))
    await useDiaryStore().updateEntryQuantity('entry-1', 1)
    expect(await db.diary_entries.get('entry-1')).toMatchObject({ amount_g: 0, servings: 1, calories_total: 200 })
  })

  it.each([0, -5])('ignores the invalid quantity %d', async (quantity) => {
    await db.diary_entries.add(makeEntry())
    await useDiaryStore().updateEntryQuantity('entry-1', quantity)
    expect(await db.diary_entries.get('entry-1')).toMatchObject({ amount_g: 100, sync_status: 'synced' })
  })

  it('changes the calories of quick entries only', async () => {
    await db.food_items.bulkAdd([makeFood(), makeFood({ id: 'quick', source: 'quick_add' })])
    await db.diary_entries.bulkAdd([makeEntry(), makeEntry({ id: 'quick-entry', food_item_id: 'quick' })])
    const store = useDiaryStore()
    await store.updateQuickEntryCalories('quick-entry', 500)
    await store.updateQuickEntryCalories('entry-1', 500)

    expect(await db.diary_entries.get('quick-entry')).toMatchObject({ calories_total: 500, sync_status: 'dirty' })
    expect((await db.food_items.get('quick'))!.calories_per_100g).toBe(500)
    expect((await db.diary_entries.get('entry-1'))!.calories_total).toBe(370)
  })
})

describe('deleting and undo', () => {
  it('keeps a deletion marker for sync, and restore brings the entry back', async () => {
    await db.diary_entries.add(makeEntry())
    const store = useDiaryStore()
    await store.loadForDate(DAY)
    await store.deleteEntry('entry-1')

    expect(store.entries).toHaveLength(0)
    const deleted = (await db.diary_entries.get('entry-1'))!
    expect(deleted.deleted_at).toBeTruthy()
    expect(deleted.sync_status).toBe('dirty')

    await store.restoreEntry('entry-1', DAY)
    expect(store.entries).toHaveLength(1)
    expect(await db.diary_entries.get('entry-1')).toMatchObject({ deleted_at: null, sync_status: 'dirty' })
  })
})

describe('pasting a meal', () => {
  const item = (entry: Parameters<typeof makeEntry>[0], is_quick_add = false) =>
    toClipboardItem({ ...makeEntry(entry), food_item_name: 'Kopie', is_quick_add })

  it('copies to another day, skips deleted foods and recipes, and can be undone', async () => {
    await db.food_items.bulkAdd([makeFood(), makeFood({ id: 'gone', deleted_at: DAY })])
    const store = useDiaryStore()
    const { ids, skipped } = await store.pasteEntries([
      item({ calories_total: 123 }),
      item({ food_item_id: 'gone' }),
      item({ food_item_id: undefined, recipe_id: 'missing' }),
    ], '2026-03-12', 'snack')

    expect(ids).toHaveLength(1)
    expect(skipped).toBe(2)
    expect(store.entries[0]).toMatchObject({ date: '2026-03-12', meal_type: 'snack', calories_total: 123, sync_status: 'local' })

    await store.removeEntries(ids, '2026-03-12')
    expect(store.entries).toHaveLength(0)
  })

  it('gives a pasted quick entry its own food, independent of the original', async () => {
    await db.food_items.add(makeFood({ id: 'quick', source: 'quick_add' }))
    const store = useDiaryStore()
    await store.pasteEntries([item({ food_item_id: 'quick' }, true)], DAY, 'lunch')

    expect(store.entries[0]!.food_item_id).not.toBe('quick')
    expect(store.entryDetails[0]).toMatchObject({ is_quick_add: true, food_item_name: 'Kopie' })
  })
})

describe('getLastAmountForFood', () => {
  it('returns the most recently logged active amount', async () => {
    await db.diary_entries.bulkAdd([
      makeEntry({ id: 'old', amount_g: 40, logged_at: '2026-03-01T08:00:00.000Z' }),
      makeEntry({ id: 'new', amount_g: 80, logged_at: '2026-03-05T08:00:00.000Z' }),
      makeEntry({ id: 'deleted', amount_g: 999, logged_at: '2026-03-09T08:00:00.000Z', deleted_at: DAY }),
    ])
    const store = useDiaryStore()
    expect(await store.getLastAmountForFood('food-1')).toBe(80)
    expect(await store.getLastAmountForFood('never')).toBeNull()
  })
})

describe('adding returns the entry id', () => {
  it('so that it can be undone', async () => {
    const store = useDiaryStore()
    const food = makeFood()
    await db.food_items.add(food)
    await db.recipes.add(recipe)
    const ids = [
      await store.addEntry({ date: DAY, meal_type: 'lunch', food_item_id: food.id, amount_g: 50, food }),
      await store.addQuickEntry({ date: DAY, meal_type: 'lunch', calories: 100 }),
      await store.addRecipeEntry({ date: DAY, meal_type: 'lunch', recipe_id: 'recipe-1', servings: 1, calories_per_serving: 1, protein_per_serving_g: 1, carbs_per_serving_g: 1, fat_per_serving_g: 1 }),
    ]
    expect(store.entries.map(e => e.id).sort()).toEqual([...ids].sort())
    await store.removeEntries(ids, DAY)
    expect(store.entries).toHaveLength(0)
  })

  it('and undoing does not switch the day on screen', async () => {
    const store = useDiaryStore()
    const id = await store.addQuickEntry({ date: DAY, meal_type: 'lunch', calories: 100 })
    await store.loadForDate('2026-03-15')
    await store.removeEntries([id], DAY)
    expect(store.activeDate).toBe('2026-03-15')
    expect((await db.diary_entries.get(id))!.deleted_at).toBeTruthy()
  })
})

describe('correcting water', () => {
  it('changes, deletes and restores an entry', async () => {
    const store = useDiaryStore()
    await store.loadForDate(DAY)
    const id = await store.addWater(1000, DAY)
    await store.updateWater(id, 250)
    expect(store.totalWater).toBe(250)
    await store.updateWater(id, 0)
    expect(store.totalWater).toBe(250)
    await store.deleteWater(id)
    expect(store.totalWater).toBe(0)
    await store.restoreWater(id)
    expect(store.totalWater).toBe(250)
    expect((await db.water_entries.get(id))!.sync_status).toBe('dirty')
  })
})

describe('entries of the previous day', () => {
  it('contains only what can be logged again', async () => {
    await db.food_items.bulkAdd([makeFood(), makeFood({ id: 'gone', deleted_at: DAY }), makeFood({ id: 'quick', name: 'Pizza', source: 'quick_add' })])
    await db.diary_entries.bulkAdd([
      makeEntry({ id: 'ok', date: '2026-02-28' }),
      makeEntry({ id: 'quick', date: '2026-02-28', food_item_id: 'quick' }),
      makeEntry({ id: 'food-deleted', date: '2026-02-28', food_item_id: 'gone' }),
      makeEntry({ id: 'entry-deleted', date: '2026-02-28', deleted_at: DAY }),
      makeEntry({ id: 'older', date: '2026-02-27' }),
    ])
    const store = useDiaryStore()
    await store.loadForDate('2026-03-01')
    expect(store.previousDayEntries.map(e => [e.id, e.is_quick_add]).sort()).toEqual([['ok', false], ['quick', true]])
  })
})
