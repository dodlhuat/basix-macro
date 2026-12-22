import { describe, it, expect } from 'vitest'
import { fitLabels, nearestIndex, splitAtGaps } from '../app/utils/chart'
import { mealTypeForHour, suggestMeal } from '../app/utils/meal'

describe('nearestIndex', () => {
  it('finds the closest of ascending positions', () => {
    const positions = [10, 20, 80]
    expect([0, 14, 16, 49, 51, 500].map(x => nearestIndex(positions, x))).toEqual([0, 0, 1, 1, 2, 2])
    expect(nearestIndex([], 5)).toBe(-1)
  })
})

describe('splitAtGaps', () => {
  it('starts a new run after a gap', () => {
    expect(splitAtGaps([1, 2, 9, 10, 30], (a, b) => b - a > 5)).toEqual([[1, 2], [9, 10], [30]])
    expect(splitAtGaps([], () => true)).toEqual([])
  })
})

describe('fitLabels', () => {
  const xs = (labels: { x: number }[]) => labels.map(l => l.x)

  it('keeps labels inside the range', () => {
    expect(xs(fitLabels([{ x: 0 }, { x: 100 }, { x: 200 }], 40, 0, 200))).toEqual([20, 100, 180])
  })

  it('drops labels that would touch, never the first or last', () => {
    expect(xs(fitLabels([{ x: 20 }, { x: 40 }, { x: 70 }, { x: 100 }, { x: 120 }], 40, 0, 200))).toEqual([20, 70, 120])
  })
})

describe('suggestMeal', () => {
  it('follows the clock today and the empty meals otherwise', () => {
    expect([7, 12, 18, 23].map(mealTypeForHour)).toEqual(['breakfast', 'lunch', 'dinner', 'snack'])
    expect(suggestMeal(true, [], new Date(2026, 0, 1, 12))).toBe('lunch')
    expect(suggestMeal(false, [{ meal_type: 'breakfast' }])).toBe('lunch')
  })
})
