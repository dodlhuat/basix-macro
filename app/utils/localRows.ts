import type { Table } from 'dexie'

/** What every synced table has in common (see db/index.ts). */
interface LocalRow {
  id: string
  date?: string
  created_at: string
  updated_at: string
  sync_status: 'local' | 'synced' | 'dirty'
  deleted_at?: string | null
}

/** Merges `changes` into a row and queues it for sync. Returns false if it no longer exists. */
export async function updateRow<T extends LocalRow>(table: Table<T, string>, id: string, changes: Partial<T>): Promise<boolean> {
  const row = await table.get(id)
  if (!row) return false
  await table.put({ ...row, ...changes, updated_at: new Date().toISOString(), sync_status: 'dirty' })
  return true
}

/** Keeps the row with a deletion marker, so the deletion reaches other devices. */
export function softDeleteRow<T extends LocalRow>(table: Table<T, string>, id: string): Promise<boolean> {
  return updateRow(table, id, { deleted_at: new Date().toISOString() } as Partial<T>)
}

export function restoreRow<T extends LocalRow>(table: Table<T, string>, id: string): Promise<boolean> {
  return updateRow(table, id, { deleted_at: null } as Partial<T>)
}

/** Newest day first; within a day the entry added last comes first. */
export function sortNewestFirst<T extends { date: string, created_at: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
}
