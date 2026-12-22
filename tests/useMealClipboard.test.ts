import { db, makeEntry, makeFood, resetState } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { ref, type Ref } from 'vue'
import { useMealClipboard } from '../app/composables/useMealClipboard'
import { useUndo } from '../app/composables/useUndo'
import { useDiaryStore } from '../app/stores/diary'
import { useMealClipboardStore } from '../app/stores/mealClipboard'

const { showToast, state } = vi.hoisted(() => ({ showToast: vi.fn(), state: new Map<string, unknown>() }))
mockNuxtImport('useToast', () => () => ({ showToast }))
// useState is shared by key across pages; keep that behaviour without a Nuxt app.
mockNuxtImport('useState', () => (key: string, init: () => unknown) => {
  if (!state.has(key)) state.set(key, ref(init()))
  return state.get(key) as Ref
})
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key: string, params?: object) => (params ? `${key} ${JSON.stringify(params)}` : key), locale: { value: 'de' } }),
}))

const MONDAY = '2026-03-09'
const TUESDAY = '2026-03-10'
const entry = (overrides = {}) => ({ ...makeEntry({ date: MONDAY, ...overrides }), food_item_name: 'Haferflocken', is_quick_add: false })

async function activeOn(date: string) {
  return (await db.diary_entries.where('date').equals(date).toArray()).filter(e => !e.deleted_at)
}

beforeEach(async () => {
  await resetState()
  state.clear()
  showToast.mockReset()
  await db.food_items.add(makeFood())
})

describe('meal clipboard store', () => {
  it('holds a snapshot with count and calories until it is cleared', () => {
    const store = useMealClipboardStore()
    store.copyMeal([entry(), entry({ id: 'b', calories_total: 130 })], MONDAY, 'breakfast')
    expect(store).toMatchObject({ hasContent: true, count: 2, totalKcal: 500, source: { date: MONDAY, mealType: 'breakfast' } })

    store.clear()
    expect(store).toMatchObject({ hasContent: false, count: 0, totalKcal: 0, source: null })
  })

  it('keeps the previous meal when an empty one is copied', () => {
    const store = useMealClipboardStore()
    store.copyMeal([entry()], MONDAY, 'breakfast')
    store.copyMeal([], TUESDAY, 'lunch')
    expect(store.source).toEqual({ date: MONDAY, mealType: 'breakfast' })
  })
})

describe('useMealClipboard', () => {
  it('recognises the copied meal only on its own day', () => {
    const date = ref(MONDAY)
    const { copy, isSource } = useMealClipboard(date)
    copy([entry()], 'breakfast')
    expect(isSource('breakfast')).toBe(true)
    expect(isSource('lunch')).toBe(false)
    date.value = TUESDAY
    expect(isSource('breakfast')).toBe(false)
  })

  it('pastes onto several days, and undo removes only the last paste', async () => {
    const date = ref(MONDAY)
    const meals = useMealClipboard(date)
    meals.copy([entry()], 'breakfast')
    date.value = TUESDAY
    await meals.paste('lunch')
    date.value = '2026-03-11'
    await meals.paste('lunch')
    expect(await activeOn('2026-03-11')).toHaveLength(1)

    await useUndo().runUndo()
    expect(await activeOn('2026-03-11')).toHaveLength(0)
    expect(await activeOn(TUESDAY)).toHaveLength(1)
    expect(useUndo().undo.value).toBeNull()
  })

  it('pastes once on a double tap', async () => {
    const meals = useMealClipboard(ref(TUESDAY))
    meals.copy([entry()], 'breakfast')
    await Promise.all([meals.paste('lunch'), meals.paste('lunch')])
    expect(await activeOn(TUESDAY)).toHaveLength(1)
  })

  it('reports skipped foods, and an error without undo when nothing is left', async () => {
    const meals = useMealClipboard(ref(TUESDAY))
    meals.copy([entry(), entry({ id: 'b', food_item_id: 'gone' })], 'breakfast')
    await meals.paste('lunch')
    expect(useUndo().undo.value!.message).toBe('mealClipboard.pastedSkippedToast {"n":1,"skipped":1}')

    useUndo().dismissUndo()
    meals.copy([entry({ food_item_id: 'gone' })], 'breakfast')
    await meals.paste('dinner')
    expect(showToast).toHaveBeenLastCalledWith('mealClipboard.nothingPasted', 'error')
    expect(useUndo().undo.value).toBeNull()
    expect(meals.pastingMeal.value).toBeNull()
  })

  it('restores a deleted entry, also from another page', async () => {
    await db.diary_entries.add(makeEntry({ date: MONDAY }))
    await useDiaryStore().loadForDate(MONDAY)
    await useMealClipboard(ref(MONDAY)).deleteEntryWithUndo({ id: 'entry-1', food_item_name: 'Haferflocken' })
    expect(await activeOn(MONDAY)).toHaveLength(0)

    await useDiaryStore().loadForDate(TUESDAY)
    await useUndo().runUndo()
    expect(useDiaryStore().activeDate).toBe(TUESDAY)
    expect(await activeOn(MONDAY)).toHaveLength(1)
  })

  it('repeats a meal of the day before, without touching the clipboard', async () => {
    await db.diary_entries.bulkAdd([
      makeEntry({ date: MONDAY }),
      makeEntry({ id: 'lunch', date: MONDAY, meal_type: 'lunch' }),
    ])
    await useDiaryStore().loadForDate(TUESDAY)
    const meals = useMealClipboard(ref(TUESDAY))
    expect(meals.previousMeal('breakfast').map(e => e.id)).toEqual(['entry-1'])
    expect(meals.previousMeal('dinner')).toEqual([])

    await meals.repeatPreviousMeal('breakfast')
    expect((await activeOn(TUESDAY)).map(e => e.meal_type)).toEqual(['breakfast'])
    expect(meals.clipboard.hasContent).toBe(false)

    await useUndo().runUndo()
    expect(await activeOn(TUESDAY)).toHaveLength(0)
    expect(await activeOn(MONDAY)).toHaveLength(2)
  })
})
