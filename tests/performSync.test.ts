import { db, makeEntry, makeFood, makeUser, resetState, T0 } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { performSync } from '../app/composables/useSyncEngine'
import { useAuthStore } from '../app/stores/auth'
import { useSyncStore } from '../app/stores/sync'
import { useUserStore } from '../app/stores/user'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
mockNuxtImport('useApi', () => () => ({ post }))

const SERVER_TIME = '2026-03-10T12:00:00.000Z'
const LATER = '2026-03-10T11:00:00.000Z'

function respond(push_results: Record<string, unknown> = {}, changes: Record<string, unknown> = {}) {
  return { server_time: SERVER_TIME, push_results, changes }
}

function payload(call = 0) {
  return post.mock.calls[call]![1] as {
    since: string | null
    profile: Record<string, unknown> | null
    tables: Record<string, Record<string, unknown>[]>
  }
}

beforeEach(async () => {
  await resetState()
  post.mockReset()
  post.mockResolvedValue(respond())
  const authStore = useAuthStore()
  authStore.token = 'token'
})

describe('performSync: guards', () => {
  it('does nothing without a session', async () => {
    useAuthStore().token = null
    expect((await performSync()).ok).toBe(false)
    expect(post).not.toHaveBeenCalled()
  })

  it('does not run twice at the same time', async () => {
    const results = await Promise.all([performSync(), performSync()])
    expect(results.map(r => r.ok)).toEqual([true, false])
    expect(post).toHaveBeenCalledTimes(1)
  })
})

describe('performSync: push', () => {
  it('sends only unsynced rows, including deletions, since the last sync', async () => {
    useSyncStore().setLastSyncedAt(T0)
    await db.food_items.bulkAdd([
      makeFood({ id: 'synced' }),
      makeFood({ id: 'new', sync_status: 'local' }),
      makeFood({ id: 'deleted', sync_status: 'dirty', deleted_at: LATER }),
    ])
    await performSync()

    expect(payload().since).toBe(T0)
    expect(payload().tables.food_items!.map(r => r.id).sort()).toEqual(['deleted', 'new'])
    expect(payload().tables.food_items!.find(r => r.id === 'deleted')!.deleted_at).toBe(LATER)
  })

  it('sends everything and pulls everything on a full sync', async () => {
    useSyncStore().setLastSyncedAt(T0)
    await db.food_items.add(makeFood())
    await performSync({ full: true })

    expect(payload().since).toBeNull()
    expect(payload().tables.food_items).toHaveLength(1)
  })

  it('marks applied rows as synced and leaves rejected ones pending', async () => {
    await db.food_items.bulkAdd([makeFood({ id: 'ok', sync_status: 'dirty' }), makeFood({ id: 'bad', sync_status: 'dirty' })])
    post.mockResolvedValue(respond({ food_items: [{ id: 'ok', status: 'applied' }, { id: 'bad', status: 'invalid' }] }))
    await performSync()

    expect((await db.food_items.get('ok'))!.sync_status).toBe('synced')
    expect((await db.food_items.get('bad'))!.sync_status).toBe('dirty')
    expect(useSyncStore().pendingCount).toBe(1)
  })

  it('adopts the server version when the push was superseded', async () => {
    await db.food_items.add(makeFood({ name: 'Alt', sync_status: 'dirty' }))
    post.mockResolvedValue(respond({
      food_items: [{ id: 'food-1', status: 'superseded', server: { id: 'food-1', name: 'Neu', updated_at: LATER } }],
    }))
    await performSync()

    expect(await db.food_items.get('food-1')).toMatchObject({ name: 'Neu', updated_at: LATER, sync_status: 'synced' })
  })

  it('keeps a row pending if it was edited while the request was running', async () => {
    await db.diary_entries.add(makeEntry({ sync_status: 'dirty' }))
    post.mockImplementation(async () => {
      await db.diary_entries.update('entry-1', { amount_g: 250, updated_at: LATER, sync_status: 'dirty' })
      return respond({ diary_entries: [{ id: 'entry-1', status: 'applied' }] })
    })
    await performSync()

    expect(await db.diary_entries.get('entry-1')).toMatchObject({ amount_g: 250, sync_status: 'dirty' })
  })

  it('does not overwrite a newer edit made during the request with a superseding server row', async () => {
    await db.food_items.add(makeFood({ sync_status: 'dirty' }))
    post.mockImplementation(async () => {
      await db.food_items.update('food-1', { name: 'Gerade bearbeitet', updated_at: LATER, sync_status: 'dirty' })
      return respond({
        food_items: [{ id: 'food-1', status: 'superseded', server: { id: 'food-1', name: 'Server', updated_at: '2026-01-02T00:00:00.000Z' } }],
      })
    })
    await performSync()

    expect(await db.food_items.get('food-1')).toMatchObject({ name: 'Gerade bearbeitet', sync_status: 'dirty' })
  })
})

describe('performSync: pull', () => {
  it('stores new remote rows as synced', async () => {
    post.mockResolvedValue(respond({}, { food_items: [{ id: 'remote', name: 'Remote', updated_at: LATER, deleted_at: null }] }))
    await performSync()

    expect(await db.food_items.get('remote')).toMatchObject({ name: 'Remote', created_at: LATER, sync_status: 'synced' })
  })

  it('applies a deletion made on another device', async () => {
    await db.food_items.add(makeFood())
    post.mockResolvedValue(respond({}, { food_items: [{ id: 'food-1', updated_at: LATER, deleted_at: LATER }] }))
    await performSync()

    expect((await db.food_items.get('food-1'))!.deleted_at).toBe(LATER)
  })

  it('keeps a newer local row', async () => {
    await db.food_items.add(makeFood({ name: 'Lokal', updated_at: LATER, sync_status: 'dirty' }))
    post.mockResolvedValue(respond({}, { food_items: [{ id: 'food-1', name: 'Älter', updated_at: T0 }] }))
    await performSync()

    expect(await db.food_items.get('food-1')).toMatchObject({ name: 'Lokal', sync_status: 'dirty' })
  })
})

describe('performSync: profile', () => {
  it('adopts the remote profile on a device without one', async () => {
    const { created_at: _c, sync_status: _s, ...remote } = makeUser({ id: 'remote-user', name: 'Remote' })
    post.mockResolvedValue(respond({}, { profile: remote }))
    await performSync()

    expect(useUserStore().isOnboarded).toBe(true)
    expect(await db.users.get('remote-user')).toMatchObject({ name: 'Remote', sync_status: 'synced' })
  })

  it('pushes a changed profile and marks it as synced', async () => {
    await useUserStore().saveUser(makeUser({ calorie_goal: 1900, sync_status: 'dirty' }))
    post.mockResolvedValue(respond({ profile: { status: 'applied' } }))
    await performSync()

    expect(payload().profile).toMatchObject({ calorie_goal: 1900 })
    expect((await db.users.get('user-1'))!.sync_status).toBe('synced')
  })

  it('pushes a changed profile that is not loaded yet, right after the app starts', async () => {
    await db.users.add(makeUser({ sync_status: 'dirty', calorie_goal: 1800 }))
    await performSync()
    expect(payload().profile).toMatchObject({ id: 'user-1', calorie_goal: 1800 })
  })

  it('does not push an unchanged profile', async () => {
    await useUserStore().saveUser(makeUser())
    await performSync()
    expect(payload().profile).toBeNull()
  })

  it('keeps the profile pending if it was edited while the request was running', async () => {
    const userStore = useUserStore()
    await userStore.saveUser(makeUser({ sync_status: 'dirty' }))
    post.mockImplementation(async () => {
      await userStore.updateSetting('water_goal_ml', 3000)
      return respond({ profile: { status: 'applied' } })
    })
    await performSync()

    expect(await db.users.get('user-1')).toMatchObject({ water_goal_ml: 3000, sync_status: 'dirty' })
  })
})

describe('performSync: first sync of a session', () => {
  it('is always full, even if an older session left a sync date behind', async () => {
    useSyncStore().setLastSyncedAt(T0)
    useAuthStore().initialSyncPending = true
    await performSync()

    expect(payload().since).toBeNull()
    expect(useAuthStore().initialSyncPending).toBe(false)

    await performSync()
    expect(payload(1).since).toBe(SERVER_TIME)
  })
})

describe('performSync: failure', () => {
  it('reports the error and changes nothing, so the next sync retries', async () => {
    useSyncStore().setLastSyncedAt(T0)
    useAuthStore().initialSyncPending = true
    await db.food_items.add(makeFood({ sync_status: 'dirty' }))
    post.mockRejectedValue({ status: 500, message: 'Server Error' })

    expect(await performSync()).toEqual({ ok: false, error: 'failed' })
    expect(useSyncStore()).toMatchObject({ syncError: 'failed', isSyncing: false, lastSyncedAt: T0 })
    expect(useAuthStore().initialSyncPending).toBe(true)
    expect((await db.food_items.get('food-1'))!.sync_status).toBe('dirty')
  })

  it('tells a missing connection from a server error', async () => {
    post.mockRejectedValue({ status: null, message: 'Keine Verbindung zum Server.' })
    expect((await performSync()).error).toBe('connection')
  })

  it('does not report an ended session as a sync error', async () => {
    post.mockRejectedValue({ status: 401, message: 'Unauthenticated.' })
    expect((await performSync()).ok).toBe(false)
    expect(useSyncStore().syncError).toBeNull()
  })

  it('ignores the answer if the data was deleted while the request was running', async () => {
    await useUserStore().saveUser(makeUser())
    post.mockImplementation(async (path: string) => {
      if (path !== '/sync') return
      await useUserStore().resetAllData()
      return respond({}, { food_items: [{ id: 'remote', name: 'Remote', updated_at: LATER }] })
    })
    expect((await performSync()).ok).toBe(false)

    expect(await db.food_items.count()).toBe(0)
    expect(useSyncStore().lastSyncedAt).toBeNull()
  })
})
