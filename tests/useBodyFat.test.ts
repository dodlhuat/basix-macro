import { describe, expect, it } from 'vitest'
import { useBodyFat } from '../app/composables/useBodyFat'

const { calcBodyFat } = useBodyFat()

describe('calcBodyFat (US Navy)', () => {
  it('calculates men without hip circumference', () => {
    expect(calcBodyFat({ gender: 'male', height_cm: 180, neck_cm: 40, waist_cm: 90 })).toEqual({ value: 18.4, category: 'average' })
  })

  it('calculates women with hip circumference, and uses the same formula for other', () => {
    const body = { height_cm: 165, neck_cm: 33, waist_cm: 75, hip_cm: 100 }
    expect(calcBodyFat({ gender: 'female', ...body })).toEqual({ value: 29.4, category: 'average' })
    expect(calcBodyFat({ gender: 'other', ...body })).toEqual({ value: 29.4, category: 'average' })
  })

  it.each([[72, 'essential'], [78, 'athlete'], [85, 'fitness'], [90, 'average'], [110, 'obese']])(
    'rates a man with %d cm waist as %s', (waist_cm, category) => {
      expect(calcBodyFat({ gender: 'male', height_cm: 180, neck_cm: 40, waist_cm }).category).toBe(category)
    })
})
