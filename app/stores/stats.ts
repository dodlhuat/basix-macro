import { defineStore } from 'pinia'
import type { DayTotal } from '../composables/useStats'

export type Period = 7 | 30 | 90

export const useStatsStore = defineStore('stats', () => {
  const period = ref<Period>(7)
  const days = ref<DayTotal[]>([])
  // Loading from the start: before the first load there is no "no data" yet.
  const isLoading = ref(true)

  async function loadPeriod(p: Period) {
    isLoading.value = true
    period.value = p
    try {
      await aggregate(p)
    } finally {
      // Unless another period was picked in the meantime.
      if (period.value === p) isLoading.value = false
    }
  }

  async function aggregate(p: Period) {
    const { db } = await import('../../db')

    // Build date range: last p days ending today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const dateStrings: string[] = []
    for (let i = p - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      dateStrings.push(toLocalDateStr(d))
    }

    // Aggregate diary entries per day
    const allEntries = await db.diary_entries
      .where('date')
      .anyOf(dateStrings)
      .filter(row => !row.deleted_at)
      .toArray()

    const allWater = await db.water_entries
      .where('date')
      .anyOf(dateStrings)
      .filter(row => !row.deleted_at)
      .toArray()

    const allActivities = await db.activity_entries
      .where('date')
      .anyOf(dateStrings)
      .filter(row => !row.deleted_at)
      .toArray()

    // Another period was picked in the meantime.
    if (period.value !== p) return

    days.value = dateStrings.map((date) => {
      const dayEntries = allEntries.filter(e => e.date === date)
      const dayWater = allWater.filter(w => w.date === date)
      return {
        date,
        calories: Math.round(dayEntries.reduce((s, e) => s + e.calories_total, 0)),
        protein_g: Math.round(dayEntries.reduce((s, e) => s + e.protein_total_g, 0) * 10) / 10,
        carbs_g: Math.round(dayEntries.reduce((s, e) => s + e.carbs_total_g, 0) * 10) / 10,
        fat_g: Math.round(dayEntries.reduce((s, e) => s + e.fat_total_g, 0) * 10) / 10,
        water_ml: dayWater.reduce((s, w) => s + w.amount_ml, 0),
        burned_kcal: Math.round(allActivities.filter(a => a.date === date).reduce((s, a) => s + a.calories_burned, 0)),
      }
    })
  }

  const loggedDays = computed(() => days.value.filter(d => d.calories > 0))

  return { period, days, loggedDays, isLoading, loadPeriod }
})
