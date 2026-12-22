import type { OFFProduct } from '../composables/useOpenFoodFacts'

const NUTRIENTS = {
  protein: ['proteins', 'protein_per_100g'],
  carbs: ['carbohydrates', 'carbs_per_100g'],
  fat: ['fat', 'fat_per_100g'],
  fiber: ['fiber', 'fiber_per_100g'],
  sugar: ['sugars', 'sugar_per_100g'],
} as const

type MappedNutrients = Partial<Record<typeof NUTRIENTS[keyof typeof NUTRIENTS][1], number>>

/**
 * Food form query for a product whose calories are missing: only what Open Food Facts
 * really knows. `mapToFoodItem` fills unknown macros with 0, which must not be prefilled.
 */
export function incompleteProductQuery(
  product: OFFProduct,
  mapped: MappedNutrients & { name: string, brand?: string, barcode?: string },
): Record<string, string> {
  const n = (product.nutriments ?? {}) as Record<string, number | undefined>
  const hasServing = (product.serving_quantity ?? 0) > 0
  const query: Record<string, string> = { missing: 'calories', name: mapped.name }
  if (mapped.brand) query.brand = mapped.brand
  if (mapped.barcode) query.barcode = mapped.barcode

  for (const [key, [source, target]] of Object.entries(NUTRIENTS)) {
    const isKnown = n[`${source}_100g`] != null || (hasServing && n[`${source}_serving`] != null)
    if (isKnown && mapped[target] != null) query[key] = String(mapped[target])
  }
  return query
}
