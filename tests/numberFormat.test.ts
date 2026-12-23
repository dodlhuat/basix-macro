import { describe, expect, it } from 'vitest'
import { formatDelta, formatGrams, formatNumber, formatOfGoal, formatUnit } from '../app/utils/numberFormat'

describe('numberFormat', () => {
  it('uses the decimal sign of the language and no grouping', () => {
    expect(formatNumber(80, 'de', 1)).toBe('80,0')
    expect(formatNumber(80, 'en', 1)).toBe('80.0')
    expect(formatNumber(2350, 'de')).toBe('2350')
  })

  it('keeps decimals that were entered', () => {
    expect(formatNumber(12.5, 'de')).toBe('12,5')
    expect(formatNumber(100, 'de')).toBe('100')
  })

  it('keeps number and unit together', () => {
    expect(formatUnit(100, 'g', 'de')).toBe('100\u00a0g')
    expect(formatOfGoal(87, 147, 'g', 'en')).toBe('87\u00a0/\u00a0147\u00a0g')
  })

  it('shows nutrients with one decimal at most', () => {
    expect(formatGrams(20, 'de')).toBe('20\u00a0g')
    expect(formatGrams(20.46, 'de')).toBe('20,5\u00a0g')
  })

  it('writes changes with their sign', () => {
    expect(formatDelta(0.4, 'de')).toBe('+0,4')
    expect(formatDelta(-0.4, 'en')).toBe('−0.4')
    expect(formatDelta(0, 'de')).toBe('±0')
  })
})
