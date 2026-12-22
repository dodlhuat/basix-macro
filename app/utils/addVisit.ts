import type { MealType } from './mealClipboard'

/** One thing logged while the add page was open. */
export interface AddedEntry {
  id: string
  kcal: number
  meal: MealType
}

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

/** Totals for the summary bar; `meals` are the meals touched, in the order of the day. */
export function summarizeAdded(entries: AddedEntry[]) {
  return {
    count: entries.length,
    kcal: Math.round(entries.reduce((sum, entry) => sum + entry.kcal, 0)),
    meals: MEAL_ORDER.filter(meal => entries.some(entry => entry.meal === meal)),
  }
}
