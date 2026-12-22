import { describe, expect, it } from 'vitest'
import { changedNutrients } from '../app/utils/foodCorrection'
import type { AdminFoodSubmission } from '../app/composables/useAdminFoodSubmissions'

const values = { calories_per_100g: 60, protein_per_100g: 12.3, carbs_per_100g: 4, fat_per_100g: 1, fiber_per_100g: 2, sugar_per_100g: null }
const submission = (previous: Partial<typeof values> | null) => ({
  ...values,
  previous: previous && { origin: 'community', ...values, ...previous },
}) as unknown as AdminFoodSubmission

describe('changedNutrients', () => {
  it('is empty for a new food', () => {
    expect(changedNutrients(submission(null))).toEqual([])
  })

  it('ignores float noise and unknown on both sides', () => {
    expect(changedNutrients(submission({ protein_per_100g: 12.300000190734863 }))).toEqual([])
  })

  it('lists only the changed values, an unknown old one as null', () => {
    expect(changedNutrients(submission({ calories_per_100g: 10, fiber_per_100g: null as unknown as number }))).toEqual([
      { field: 'calories_per_100g', before: 10, after: 60 },
      { field: 'fiber_per_100g', before: null, after: 2 },
    ])
  })
})
