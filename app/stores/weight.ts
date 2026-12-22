import { defineStore } from 'pinia'
import type { WeightEntry } from '../../db'
import { computeWeeklyAverages } from '../utils/weeklyAverage'

export const useWeightStore = defineStore('weight', () => {
  const entries = ref<WeightEntry[]>([])

  async function loadEntries(): Promise<void> {
    const { db } = await import('../../db')
    entries.value = sortNewestFirst(excludeDeleted(await db.weight_entries.toArray()))
  }

  /**
   * Adds a weight, or changes the one with `id`. There is one weight per day: others on that
   * day are replaced (`replaced`, newest first). `undo` brings back the previous state.
   */
  async function saveEntry(input: { id?: string, weight_kg: number, date: string, note?: string }): Promise<{ id: string, replaced: WeightEntry[], undo: () => Promise<void> }> {
    const { db } = await import('../../db')
    const { weight_kg, date, note } = input
    const id = input.id ?? crypto.randomUUID()

    const { before, replaced } = await db.transaction('rw', db.weight_entries, async () => {
      const before = await db.weight_entries.get(id)
      const others = await db.weight_entries.where('date').equals(date).filter(w => !w.deleted_at && w.id !== id).toArray()
      for (const other of others) await softDeleteRow(db.weight_entries, other.id)

      if (before) {
        await updateRow(db.weight_entries, id, { weight_kg, date, note })
      } else {
        const now = new Date().toISOString()
        await db.weight_entries.add({ id, date, weight_kg, note, created_at: now, updated_at: now, sync_status: 'local' })
      }
      return { before, replaced: sortNewestFirst(others) }
    })
    await loadEntries()

    async function undo() {
      await db.transaction('rw', db.weight_entries, async () => {
        if (before) await updateRow(db.weight_entries, id, { weight_kg: before.weight_kg, date: before.date, note: before.note })
        else await softDeleteRow(db.weight_entries, id)
        for (const other of replaced) await restoreRow(db.weight_entries, other.id)
      })
      await loadEntries()
    }

    return { id, replaced, undo }
  }

  async function addEntry(weight_kg: number, date: string, note?: string): Promise<string> {
    return (await saveEntry({ weight_kg, date, note })).id
  }

  async function deleteEntry(id: string): Promise<void> {
    const { db } = await import('../../db')
    await softDeleteRow(db.weight_entries, id)
    await loadEntries()
  }

  async function restoreEntry(id: string): Promise<void> {
    const { db } = await import('../../db')
    await restoreRow(db.weight_entries, id)
    await loadEntries()
  }

  const latestEntry = computed(() =>
    entries.value.length ? entries.value[0] : null,
  )

  const chartData = computed(() =>
    [...entries.value]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-90),
  )

  const weeklyAverages = computed(() => computeWeeklyAverages(entries.value).slice(-26))

  return { entries, latestEntry, chartData, weeklyAverages, loadEntries, saveEntry, addEntry, deleteEntry, restoreEntry }
})
