import { describe, expect, it } from 'vitest'
import { weightTrend } from '../app/utils/weightTrend'
import { entryLabel, QUICK_ENTRY_NAME, UNKNOWN_FOOD_NAME } from '../app/utils/entryNames'

describe('weightTrend', () => {
  it.each([
    ['cut', -0.5, 'good'], ['light_cut', 0.5, 'bad'],
    ['bulk', 0.5, 'good'], ['lean_bulk', -0.5, 'bad'],
    ['maintain', 0.5, 'neutral'], ['cut', 0, 'neutral'], [undefined, 1, 'neutral'],
  ] as const)('goal %s, change %s kg: %s', (goal, delta, expected) => {
    expect(weightTrend(delta, goal)).toBe(expected)
  })
})

describe('entryLabel', () => {
  const t = (key: string) => key
  it('translates only the fallback names', () => {
    expect(entryLabel({ food_item_name: QUICK_ENTRY_NAME, is_quick_add: true }, t)).toBe('diary.quickAdd.title')
    expect(entryLabel({ food_item_name: UNKNOWN_FOOD_NAME }, t)).toBe('entry.unknownFood')
    expect(entryLabel({ food_item_name: 'Pizza', is_quick_add: true }, t)).toBe('Pizza')
    expect(entryLabel({ food_item_name: QUICK_ENTRY_NAME }, t)).toBe(QUICK_ENTRY_NAME)
  })
})
