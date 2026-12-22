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
