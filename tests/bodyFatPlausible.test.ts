import { describe, expect, it } from 'vitest'
import { calcPlausibleBodyFat } from '../app/composables/useBodyFat'

const male = { gender: 'male' as const, height_cm: 180, neck_cm: 38, waist_cm: 85 }

describe('calcPlausibleBodyFat', () => {
  it('returns value and category for plausible measurements', () => {
    expect(calcPlausibleBodyFat(male)).toEqual({ value: expect.any(Number), category: expect.any(String) })
  })

  it('rejects impossible or incomplete measurements', () => {
    expect(calcPlausibleBodyFat({ ...male, waist_cm: 38 })).toBeNull()
    expect(calcPlausibleBodyFat({ ...male, neck_cm: 0 })).toBeNull()
    expect(calcPlausibleBodyFat({ ...male, gender: 'female' })).toBeNull()
    expect(calcPlausibleBodyFat({ ...male, waist_cm: 39 })).toBeNull()
  })
})
