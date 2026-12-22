import { describe, expect, it } from 'vitest'
import { axisDates, axisValues, datePosition, daysBetween } from '../app/utils/timeAxis'

describe('dates', () => {
  it('keeps distances across daylight saving changes', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
  })

  it('places entries by date, not by index', () => {
    expect(datePosition('2026-03-02', '2026-03-01', '2026-03-11')).toBeCloseTo(0.1)
    expect(datePosition('2026-03-01', '2026-03-01', '2026-03-01')).toBe(0.5)
  })

  it('labels both ends and never repeats a date', () => {
    expect(axisDates('2026-03-01', '2026-03-31', 4)).toEqual(['2026-03-01', '2026-03-11', '2026-03-21', '2026-03-31'])
    expect(axisDates('2026-03-01', '2026-03-02', 4)).toEqual(['2026-03-01', '2026-03-02'])
    expect(axisDates('2026-03-01', '2026-03-01', 4)).toEqual(['2026-03-01'])
  })
})

describe('axisValues', () => {
  it.each([
    [0, 2700, [0, 1000, 2000, 3000]],
    [79.2, 81.1, [79, 80, 81, 82]],
    [18, 18.6, [18, 18.2, 18.4, 18.6]],
  ])('%d to %d', (min, max, expected) => {
    expect(axisValues(min, max)).toEqual(expected)
  })

  it('always encloses the range, also for a single value', () => {
    for (const [min, max] of [[80, 80], [0, 0], [79.9, 80.1], [-3, 4], [1234, 5678]] as const) {
      const values = axisValues(min, max)
      expect(values[0]).toBeLessThanOrEqual(min)
      expect(values.at(-1)).toBeGreaterThanOrEqual(max)
      expect(values.length).toBeGreaterThan(1)
      expect(values.length).toBeLessThan(7)
    }
  })
})
