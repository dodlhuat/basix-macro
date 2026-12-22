import { describe, expect, it } from 'vitest'
import { incompleteProductQuery } from '../app/utils/incompleteProduct'

const mapped = { name: 'Müsli', brand: 'Acme', barcode: '123', protein_per_100g: 8, carbs_per_100g: 0, fat_per_100g: 0 }

describe('incompleteProductQuery', () => {
  it('passes only nutrients Open Food Facts knows, a known 0 included', () => {
    const query = incompleteProductQuery(
      { code: '123', product_name: 'Müsli', nutriments: { proteins_100g: 8, carbohydrates_100g: 0 } },
      mapped,
    )
    expect(query).toEqual({ missing: 'calories', name: 'Müsli', brand: 'Acme', barcode: '123', protein: '8', carbs: '0' })
  })

  it('counts a per-serving value only when the serving weight is known', () => {
    const nutriments = { fat_serving: 3 }
    const product = { code: '123', product_name: 'Müsli', nutriments }
    expect(incompleteProductQuery(product, { ...mapped, fat_per_100g: 10 }).fat).toBeUndefined()
    expect(incompleteProductQuery({ ...product, serving_quantity: 30 }, { ...mapped, fat_per_100g: 10 }).fat).toBe('10')
  })
})
