import type { MealType } from './mealClipboard'

export const MEAL_TYPES: readonly MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

export function mealTypeForHour(hour: number): MealType {
  if (hour >= 6 && hour < 11) return 'breakfast'
  if (hour >= 11 && hour < 15) return 'lunch'
  if (hour >= 15 && hour < 20) return 'dinner'
  return 'snack'
}

/**
 * Which meal to preselect. Today the clock decides; on any other day it says nothing,
 * so the first meal without entries is taken.
 */
export function suggestMeal(isToday: boolean, logged: { meal_type: string }[], now = new Date()): MealType {
  if (isToday) return mealTypeForHour(now.getHours())
  return MEAL_TYPES.find(type => !logged.some(e => e.meal_type === type)) ?? 'snack'
}
