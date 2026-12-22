import { describe, expect, it } from 'vitest'
import { summarizeAdded } from '../app/utils/addVisit'

describe('summarizeAdded', () => {
  it('is empty without entries', () => {
    expect(summarizeAdded([])).toEqual({ count: 0, kcal: 0, meals: [] })
  })

  it('totals the calories and lists each meal once, in day order', () => {
    expect(summarizeAdded([
      { id: 'a', kcal: 100.4, meal: 'dinner' },
      { id: 'b', kcal: 200.4, meal: 'breakfast' },
      { id: 'c', kcal: 0, meal: 'dinner' },
    ])).toEqual({ count: 3, kcal: 301, meals: ['breakfast', 'dinner'] })
  })
})
