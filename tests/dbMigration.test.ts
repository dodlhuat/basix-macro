import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'

it('upgrades a version 1 database without losing data', async () => {
  const old = new Dexie('BasixMacroDB')
  old.version(1).stores({
    users: 'id, sync_status',
    food_items: 'id, name, barcode, is_favorite, last_used_at, source, sync_status',
    recipes: 'id, name, sync_status',
    recipe_ingredients: 'id, recipe_id, food_item_id',
    diary_entries: 'id, date, meal_type, food_item_id, recipe_id, sync_status',
    weight_entries: 'id, date, sync_status',
    water_entries: 'id, date, sync_status',
    sync_queue: 'id, table_name, operation, created_at, retry_count',
  })
  await old.table('users').add({ id: 'u', name: 'Alt' })
  await old.table('weight_entries').add({ id: 'w', date: '2026-01-01', weight_kg: 80, sync_status: 'local' })
  await old.table('recipe_ingredients').add({ id: 'i', recipe_id: 'r', food_item_id: 'f', amount_g: 50, created_at: '2026-01-01' })
  old.close()

  const { db } = await import('../db')
  expect(await db.users.get('u')).toMatchObject({ name: 'Alt', water_goal_ml: 2000, adaptive_calories_enabled: false, deleted_at: null })
  expect(await db.weight_entries.get('w')).toMatchObject({ weight_kg: 80, sync_status: 'local', deleted_at: null })
  expect(await db.recipe_ingredients.get('i')).toMatchObject({ amount_g: 50, sync_status: 'synced', updated_at: '2026-01-01' })
  expect(db.tables.map(t => t.name)).not.toContain('sync_queue')
  expect(await db.activity_entries.count()).toBe(0)
})
