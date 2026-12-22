import { db, makeFood, resetState } from './helpers/db'
import { beforeEach, describe, expect, it } from 'vitest'
import { useRecipesStore } from '../app/stores/recipes'

beforeEach(async () => {
  await resetState()
  await db.food_items.bulkAdd([
    makeFood({ id: 'oats' }),
    makeFood({ id: 'milk', calories_per_100g: 65, protein_per_100g: 3.4, carbs_per_100g: 4.8, fat_per_100g: 3.5 }),
  ])
})

describe('recipes store', () => {
  it('calculates totals and rounded values per serving', async () => {
    const store = useRecipesStore()
    const id = await store.createRecipe('Porridge', 3)
    await store.addIngredient(id, 'oats', 100)
    await store.addIngredient(id, 'milk', 200)

    expect(store.activeRecipe!.total_calories).toBeCloseTo(500)
    expect(store.activeRecipe).toMatchObject({ calories_per_serving: 167, protein_per_serving_g: 6.6, fat_per_serving_g: 4.7 })
  })

  it('updates nutrition when ingredients change or are removed', async () => {
    const store = useRecipesStore()
    const id = await store.createRecipe('Porridge', 1)
    const oats = await store.addIngredient(id, 'oats', 100)
    const milk = await store.addIngredient(id, 'milk', 100)
    await store.updateIngredient(oats, 50)
    expect(store.activeRecipe!.total_calories).toBeCloseTo(250)

    await store.removeIngredient(milk, id)
    expect(store.activeRecipe!.total_calories).toBeCloseTo(185)
    expect((await db.recipe_ingredients.get(milk))!).toMatchObject({ sync_status: 'dirty' })
  })

  it('creates a recipe with all ingredients at once', async () => {
    const store = useRecipesStore()
    const id = await store.createRecipeWithIngredients('Mahlzeit', [
      { food_item_id: 'oats', amount_g: 100 }, { food_item_id: 'milk', amount_g: 100 },
    ])
    expect((await store.loadRecipe(id))!.ingredients).toHaveLength(2)
  })

  it('stores servings and description of a recipe created at once', async () => {
    const store = useRecipesStore()
    const id = await store.createRecipeWithIngredients('Porridge', [{ food_item_id: 'oats', amount_g: 200 }], { servings: 2, description: 'Warm' })
    expect(await store.loadRecipe(id)).toMatchObject({ servings: 2, description: 'Warm', calories_per_serving: 370 })
  })

  it('soft-deletes the recipe together with its ingredients', async () => {
    const store = useRecipesStore()
    const id = await store.createRecipeWithIngredients('Weg', [{ food_item_id: 'oats', amount_g: 100 }])
    await store.deleteRecipe(id)

    expect(store.recipes).toHaveLength(0)
    expect(await store.loadRecipe(id)).toBeNull()
    for (const row of [(await db.recipes.get(id))!, ...await db.recipe_ingredients.toArray()]) {
      expect(row.deleted_at).toBeTruthy()
      expect(row.sync_status).toBe('dirty')
    }
  })
})
