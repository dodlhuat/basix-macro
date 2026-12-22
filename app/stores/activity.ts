import { defineStore } from 'pinia'
import type { ActivityEntry } from '../../db'

export const useActivityStore = defineStore('activity', () => {
  const entries = ref<ActivityEntry[]>([])

  async function loadEntries(): Promise<void> {
    const { db } = await import('../../db')
    entries.value = sortNewestFirst(excludeDeleted(await db.activity_entries.toArray()))
  }

  async function addEntry(name: string, calories_burned: number, date: string, duration_min?: number): Promise<string> {
    const { db } = await import('../../db')
    const now = new Date().toISOString()
    const id = crypto.randomUUID()
    await db.activity_entries.add({
      id,
      date,
      name,
      calories_burned,
      duration_min,
      created_at: now,
      updated_at: now,
      sync_status: 'local',
    })
    await loadEntries()
    return id
  }

  async function updateEntry(id: string, changes: Partial<Pick<ActivityEntry, 'name' | 'calories_burned' | 'date' | 'duration_min'>>): Promise<void> {
    const { db } = await import('../../db')
    await updateRow(db.activity_entries, id, changes)
    await loadEntries()
  }

  async function deleteEntry(id: string): Promise<void> {
    const { db } = await import('../../db')
    await softDeleteRow(db.activity_entries, id)
    await loadEntries()
  }

  async function restoreEntry(id: string): Promise<void> {
    const { db } = await import('../../db')
    await restoreRow(db.activity_entries, id)
    await loadEntries()
  }

  const latestEntry = computed(() =>
    entries.value.length ? entries.value[0] : null,
  )

  /** Sum of calories burned on a given date — feeds the "effective" daily calorie budget. */
  function totalBurnedForDate(date: string): number {
    return entries.value
      .filter(e => e.date === date)
      .reduce((sum, e) => sum + e.calories_burned, 0)
  }

  return { entries, latestEntry, loadEntries, addEntry, updateEntry, deleteEntry, restoreEntry, totalBurnedForDate }
})
