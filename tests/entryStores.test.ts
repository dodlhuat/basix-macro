import { db, makeUser, resetState } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useActivityStore } from '../app/stores/activity'
import { useAuthStore } from '../app/stores/auth'
import { useBodyFatStore } from '../app/stores/bodyFat'
import { useSyncStore } from '../app/stores/sync'
import { useUserStore } from '../app/stores/user'
import { useWeightStore } from '../app/stores/weight'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
mockNuxtImport('useApi', () => () => ({ post }))

beforeEach(resetState)

const stores = [
  { name: 'weight', use: useWeightStore, table: () => db.weight_entries, add: (date: string) => useWeightStore().addEntry(80, date) },
  { name: 'activity', use: useActivityStore, table: () => db.activity_entries, add: (date: string) => useActivityStore().addEntry('Laufen', 300, date) },
  {
    name: 'body fat',
    use: useBodyFatStore,
    table: () => db.body_fat_entries,
    add: (date: string) => useBodyFatStore().addEntry({ date, gender: 'male', height_cm: 180, neck_cm: 40, waist_cm: 90, body_fat_percent: 18.4, category: 'average' }),
  },
]

describe.each(stores)('$name store', ({ use, table, add }) => {
  it('lists newest first, soft-deletes for sync and hides deleted entries', async () => {
    await add('2026-03-01')
    const latest = await add('2026-03-05')
    await add('2026-03-03')
    const store = use()
    expect(store.entries.map(e => e.date)).toEqual(['2026-03-05', '2026-03-03', '2026-03-01'])
    expect(store.latestEntry!.id).toBe(latest)

    await store.deleteEntry(latest)
    await store.loadEntries()
    expect(store.latestEntry!.date).toBe('2026-03-03')
    const row = (await table().get(latest))!
    expect(row.deleted_at).toBeTruthy()
    expect(row.sync_status).toBe('dirty')
  })
})

describe('activity store', () => {
  it('sums burned calories per day', async () => {
    const store = useActivityStore()
    await store.addEntry('Laufen', 300, '2026-03-01')
    await store.addEntry('Rad', 150, '2026-03-01')
    await store.addEntry('Rad', 999, '2026-03-02')
    expect(store.totalBurnedForDate('2026-03-01')).toBe(450)
  })
})

describe('user store', () => {
  it('queues changed settings for sync', async () => {
    const store = useUserStore()
    await store.saveUser(makeUser())
    await store.updateLocale('en')
    expect(await db.users.get('user-1')).toMatchObject({ locale: 'en', sync_status: 'dirty' })
  })

  it('keeps the local id when adopting a remote profile', async () => {
    const store = useUserStore()
    await store.saveUser(makeUser({ sync_status: 'dirty' }))
    await store.applyRemote({ id: 'other-device', name: 'Remote', updated_at: '2026-03-01T00:00:00.000Z' })
    expect(await db.users.toArray()).toEqual([expect.objectContaining({ id: 'user-1', name: 'Remote', sync_status: 'synced' })])
  })

  it('empties every table on reset', async () => {
    const store = useUserStore()
    await store.saveUser(makeUser())
    for (const { add } of stores) await add('2026-03-01')
    await store.resetAllData()
    expect(await Promise.all(db.tables.map(t => t.count()))).toEqual(db.tables.map(() => 0))
    expect(store.isOnboarded).toBe(false)
  })

  it('logs out on reset, so the empty device cannot overwrite the account', async () => {
    post.mockReturnValue(new Promise(() => {})) // offline: must not block the reset
    useAuthStore().token = 'token'
    useSyncStore().setLastSyncedAt('2026-03-01T00:00:00.000Z')
    await useUserStore().resetAllData()

    expect(post).toHaveBeenCalledExactlyOnceWith('/auth/logout')
    expect(useAuthStore()).toMatchObject({ isAuthenticated: false, sessionExpired: false })
    expect(useSyncStore().lastSyncedAt).toBeNull()
    expect(localStorage.length).toBe(0)
  })
})

describe('one weight per day', () => {
  const active = async () => (await db.weight_entries.toArray()).filter(w => !w.deleted_at).map(w => [w.date, w.weight_kg]).sort()

  it('replaces the weight of that day, and undo brings it back', async () => {
    const store = useWeightStore()
    await store.saveEntry({ weight_kg: 80, date: '2026-03-01' })
    const { replaced, undo } = await store.saveEntry({ weight_kg: 81, date: '2026-03-01' })
    expect(replaced.map(w => w.weight_kg)).toEqual([80])
    expect(await active()).toEqual([['2026-03-01', 81]])

    await undo()
    expect(await active()).toEqual([['2026-03-01', 80]])
  })

  it('edits an entry; moving it to a taken day replaces that one', async () => {
    const store = useWeightStore()
    const { id } = await store.saveEntry({ weight_kg: 80, date: '2026-03-01' })
    await store.saveEntry({ weight_kg: 79, date: '2026-03-02' })
    const { undo } = await store.saveEntry({ id, weight_kg: 80.5, date: '2026-03-02' })
    expect(await active()).toEqual([['2026-03-02', 80.5]])

    await undo()
    expect(await active()).toEqual([['2026-03-01', 80], ['2026-03-02', 79]])
  })

  it('shows the later one first if other devices added two', async () => {
    const row = { date: '2026-03-01', updated_at: '', sync_status: 'synced' as const }
    await db.weight_entries.bulkAdd([
      { ...row, id: 'z', weight_kg: 80, created_at: '2026-03-01T07:00:00.000Z' },
      { ...row, id: 'a', weight_kg: 81, created_at: '2026-03-01T20:00:00.000Z' },
    ])
    const store = useWeightStore()
    await store.loadEntries()
    expect(store.latestEntry!.weight_kg).toBe(81)
  })
})

describe('correcting entries', () => {
  it.each(stores)('restores a deleted $name entry', async ({ use, add }) => {
    const id = await add('2026-03-01')
    await use().deleteEntry(id)
    await use().restoreEntry(id)
    expect(use().entries.map(e => [e.id, e.sync_status])).toEqual([[id, 'dirty']])
  })

  it('edits activity and body fat', async () => {
    const activity = useActivityStore()
    const id = await activity.addEntry('Laufen', 300, '2026-03-01', 30)
    await activity.updateEntry(id, { calories_burned: 250, date: '2026-03-02' })
    expect(activity.entries[0]).toMatchObject({ name: 'Laufen', calories_burned: 250, date: '2026-03-02', duration_min: 30, sync_status: 'dirty' })

    const bodyFat = useBodyFatStore()
    const entry = await stores[2]!.add('2026-03-01')
    await bodyFat.updateEntry(entry, { waist_cm: 88, body_fat_percent: 17 })
    expect(bodyFat.entries[0]).toMatchObject({ waist_cm: 88, neck_cm: 40, body_fat_percent: 17 })
  })
})
