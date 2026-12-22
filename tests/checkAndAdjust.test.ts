import { db, makeEntry, makeUser, resetState } from './helpers/db'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { subtractDays, useAdaptiveCalories } from '../app/composables/useAdaptiveCalories'
import { useUserStore } from '../app/stores/user'
import type { User, WeightEntry } from '../db'

const TODAY = '2026-03-30'

beforeEach(async () => {
  await resetState()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 30, 9) })
})
afterEach(() => { vi.useRealTimers() })

const weight = (daysAgo: number, weight_kg: number, extra: Partial<WeightEntry> = {}): WeightEntry => ({
  id: `w-${daysAgo}-${weight_kg}`, date: subtractDays(TODAY, daysAgo), weight_kg, created_at: '', updated_at: '', sync_status: 'synced', ...extra,
})

async function setup(user: Partial<User> = {}, weights = [weight(20, 80), weight(10, 80), weight(0, 80)], diaryDays = 10) {
  await useUserStore().saveUser(makeUser({ adaptive_calories_enabled: true, goal: 'cut', ...user }))
  await db.weight_entries.bulkAdd(weights)
  await db.diary_entries.bulkAdd(Array.from({ length: diaryDays }, (_, i) => makeEntry({ id: `d${i}`, date: subtractDays(TODAY, i) })))
  return useAdaptiveCalories().checkAndAdjust()
}

describe('checkAndAdjust', () => {
  it('lowers the goal by at most 200 kcal when weight stalls during a cut', async () => {
    expect(await setup()).toEqual({ adjusted: true, newGoal: 2000, deltaKcal: -200 })
    expect(await db.users.get('user-1')).toMatchObject({
      calorie_goal: 2000, adaptive_calories_last_adjusted_at: TODAY, adaptive_calories_last_delta_kcal: -200, sync_status: 'dirty',
    })
  })

  it('keeps the macro split when the goal changes', async () => {
    await setup({ calorie_goal: 2000, protein_goal_g: 150, carbs_goal_g: 200, fat_goal_g: 60 })
    expect(await db.users.get('user-1')).toMatchObject({ calorie_goal: 1800, protein_goal_g: 135, carbs_goal_g: 180, fat_goal_g: 54 })
  })

  it('raises the goal when weight stalls during a bulk', async () => {
    expect(await setup({ goal: 'bulk' })).toMatchObject({ newGoal: 2400, deltaKcal: 200 })
  })

  it('never goes below 1200 kcal', async () => {
    expect(await setup({ calorie_goal: 1300 })).toMatchObject({ newGoal: 1200 })
  })

  it.each<[string, Partial<User>, WeightEntry[] | undefined, number]>([
    ['the feature is off', { adaptive_calories_enabled: false }, undefined, 10],
    ['the last adjustment was less than a week ago', { adaptive_calories_last_adjusted_at: '2026-03-25' }, undefined, 10],
    ['the trend matches the goal', { goal: 'maintain' }, undefined, 10],
    ['there are fewer than 3 weights', {}, [weight(20, 80), weight(0, 80)], 10],
    ['tracking started less than 14 days ago', {}, [weight(10, 80), weight(5, 80), weight(0, 80)], 10],
    ['fewer than 10 diary days were logged', {}, undefined, 9],
  ])('does nothing if %s', async (_, user, weights, diaryDays) => {
    expect(await setup(user, weights, diaryDays)).toEqual({ adjusted: false })
  })

  it('ignores deleted weights', async () => {
    const typo = weight(1, 800, { deleted_at: TODAY })
    expect(await setup({ goal: 'maintain' }, [weight(20, 80), weight(10, 80), typo, weight(0, 80)])).toEqual({ adjusted: false })
  })

  it('does not count days whose diary entries were all deleted', async () => {
    await db.diary_entries.add(makeEntry({ id: 'deleted', date: subtractDays(TODAY, 12), deleted_at: TODAY }))
    expect(await setup({}, undefined, 9)).toEqual({ adjusted: false })
  })
})
