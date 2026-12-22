import { describe, it, expect } from 'vitest'
import { useStats, type DayTotal } from '../app/composables/useStats'

const { calcAverage, calcMacroPercentages, calcAdherence, dayStatus, groupByWeek } = useStats()

const days: DayTotal[] = [
  { date: '2026-06-01', calories: 1800, protein_g: 150, carbs_g: 180, fat_g: 60, water_ml: 2000, burned_kcal: 0 },
  { date: '2026-06-02', calories: 2200, protein_g: 120, carbs_g: 250, fat_g: 70, water_ml: 1500, burned_kcal: 0 },
  { date: '2026-06-03', calories: 2000, protein_g: 140, carbs_g: 200, fat_g: 65, water_ml: 1800, burned_kcal: 0 },
]

describe('calcAverage', () => {
  it('calculates average calories', () => {
    expect(calcAverage(days).calories).toBe(Math.round((1800 + 2200 + 2000) / 3))
  })

  it('calculates average protein', () => {
    expect(calcAverage(days).protein_g).toBe(Math.round((150 + 120 + 140) / 3))
  })

  it('returns zeros for empty array', () => {
    const avg = calcAverage([])
    expect(avg.calories).toBe(0)
    expect(avg.protein_g).toBe(0)
  })
})

describe('calcMacroPercentages', () => {
  it('sums to 100 for typical macros', () => {
    const { protein, carbs, fat } = calcMacroPercentages(150, 200, 70)
    expect(protein + carbs + fat).toBe(100)
  })

  it('returns zeros when all macros are 0', () => {
    const result = calcMacroPercentages(0, 0, 0)
    expect(result.protein).toBe(0)
    expect(result.carbs).toBe(0)
    expect(result.fat).toBe(0)
  })

  it('fat contributes 9 kcal/g vs 4 for protein/carbs', () => {
    // 100g protein = 400 kcal, 100g fat = 900 kcal → fat should be higher %
    const { protein, fat } = calcMacroPercentages(100, 0, 100)
    expect(fat).toBeGreaterThan(protein)
  })
})

const TODAY = '2026-06-10' // a Wednesday
const day = (date: string, calories: number, burned_kcal = 0): DayTotal =>
  ({ date, calories, protein_g: 0, carbs_g: 0, fat_g: 0, water_ml: 0, burned_kcal })

describe('dayStatus', () => {
  it.each([
    [1799, 'below'], [1800, 'on'], [2200, 'on'], [2201, 'over'], [0, 'empty'],
  ] as const)('%d kcal with a goal of 2000 is %s', (calories, expected) => {
    expect(dayStatus(day('2026-06-01', calories), 2000, TODAY)).toBe(expected)
  })

  it('raises the goal by activity', () => {
    expect(dayStatus(day('2026-06-01', 2500, 500), 2000, TODAY)).toBe('on')
    expect(dayStatus(day('2026-06-01', 2000, 500), 2000, TODAY)).toBe('below')
  })

  it('does not judge today', () => {
    expect(dayStatus(day(TODAY, 300), 2000, TODAY)).toBe('running')
  })
})

describe('calcAdherence', () => {
  it('counts only finished days with entries', () => {
    const period = [day('2026-06-06', 0), day('2026-06-07', 2000), day('2026-06-08', 700), day('2026-06-09', 2100), day(TODAY, 2000)]
    expect(calcAdherence(period, 2000, TODAY)).toEqual({ onTarget: 2, total: 3 })
    expect(calcAdherence([], 2000, TODAY)).toEqual({ onTarget: 0, total: 0 })
  })
})

describe('groupByWeek', () => {
  it('averages finished days with entries per calendar week', () => {
    const period = [
      day('2026-05-30', 1900), day('2026-05-31', 2100), // Saturday, Sunday
      day('2026-06-01', 0), day('2026-06-02', 0),
      day('2026-06-08', 2000, 300), day('2026-06-09', 1000), day(TODAY, 100),
    ]
    expect(groupByWeek(period, 2000, TODAY)).toEqual([
      { from: '2026-05-30', to: '2026-05-31', calories: 2000, goal: 2000, loggedDays: 2 },
      { from: '2026-06-01', to: '2026-06-02', calories: null, goal: null, loggedDays: 0 },
      { from: '2026-06-08', to: TODAY, calories: 1500, goal: 2150, loggedDays: 2 },
    ])
  })
})
