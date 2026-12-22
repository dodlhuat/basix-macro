// In-memory IndexedDB: importing this file must come before anything that opens Dexie.
import 'fake-indexeddb/auto'
import { createPinia, setActivePinia } from 'pinia'
import { db, type DiaryEntry, type FoodItem, type User } from '../../db'

export { db }

export const T0 = '2026-01-01T10:00:00.000Z'
const meta = { created_at: T0, updated_at: T0, sync_status: 'synced' as const, deleted_at: null }

/** Fresh Pinia, empty tables, empty localStorage. */
export async function resetState(): Promise<void> {
  setActivePinia(createPinia())
  localStorage.clear()
  await Promise.all(db.tables.map(table => table.clear()))
}

export function makeFood(overrides: Partial<FoodItem> = {}): FoodItem {
  return {
    id: 'food-1', name: 'Haferflocken', calories_per_100g: 370, protein_per_100g: 13,
    carbs_per_100g: 60, fat_per_100g: 7, source: 'manual', is_favorite: false, ...meta, ...overrides,
  }
}

export function makeEntry(overrides: Partial<DiaryEntry> = {}): DiaryEntry {
  return {
    id: 'entry-1', date: '2026-03-10', meal_type: 'breakfast', food_item_id: 'food-1',
    amount_g: 100, servings: 1, calories_total: 370, protein_total_g: 13, carbs_total_g: 60,
    fat_total_g: 7, logged_at: T0, ...meta, ...overrides,
  }
}

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1', name: 'Test', age: 30, gender: 'other', height_cm: 175, weight_kg: 75,
    activity_level: 'moderate', goal: 'maintain', calorie_goal: 2200, protein_goal_g: 150,
    carbs_goal_g: 220, fat_goal_g: 70, unit_system: 'metric', water_goal_ml: 2000, dark_mode: false,
    adaptive_calories_enabled: false, locale: 'de', ...meta, ...overrides,
  }
}
