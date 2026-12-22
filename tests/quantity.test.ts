import { describe, expect, it } from 'vitest'
import { isValidQuantity } from '../app/utils/quantity'

describe('isValidQuantity', () => {
  it('accepts positive numbers up to the maximum', () => {
    expect(isValidQuantity(0.5, 99)).toBe(true)
    expect(isValidQuantity(99, 99)).toBe(true)
  })

  it('rejects empty, zero, negative, too large and non-numbers', () => {
    for (const value of ['', 0, -1, 100, Number.NaN, Infinity, '5', null, undefined]) {
      expect(isValidQuantity(value, 99)).toBe(false)
    }
  })
})
