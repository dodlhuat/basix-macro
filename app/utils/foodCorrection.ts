import type { AdminFoodSubmission } from '../composables/useAdminFoodSubmissions'

export const CORRECTION_FIELDS = [
  'calories_per_100g',
  'protein_per_100g',
  'carbs_per_100g',
  'fat_per_100g',
  'fiber_per_100g',
  'sugar_per_100g',
] as const

export type CorrectionField = typeof CORRECTION_FIELDS[number]

export interface NutrientChange {
  field: CorrectionField
  before: number | null
  after: number | null
}

// The API delivers single-precision floats: 12.3 arrives as 12.300000190734863.
export const roundNutrient = (value: number) => Math.round(value * 10) / 10
const round = (value: number | null | undefined) => value == null ? null : roundNutrient(value)

/** What a pending correction changes, compared at one decimal. Empty for new foods. */
export function changedNutrients(submission: AdminFoodSubmission): NutrientChange[] {
  const previous = submission.previous
  if (!previous) return []
  return CORRECTION_FIELDS
    .map(field => ({ field, before: round(previous[field]), after: round(submission[field]) }))
    .filter(change => change.before !== change.after)
}
