import { db, makeFood, resetState } from './helpers/db'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { effectScope, nextTick, type EffectScope } from 'vue'
import syncPlugin from '../app/plugins/sync.client'
import { useAuthStore } from '../app/stores/auth'
import { useSyncStore } from '../app/stores/sync'

mockNuxtImport('defineNuxtPlugin', () => (setup: unknown) => setup)

const FIVE_MINUTES = 5 * 60 * 1000
let scope: EffectScope
let syncNow: ReturnType<typeof vi.fn>

function setOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
  window.dispatchEvent(new Event(online ? 'online' : 'offline'))
}

function setVisible(visible: boolean) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visible ? 'visible' : 'hidden')
  document.dispatchEvent(new Event('visibilitychange'))
}

async function leaveAndReturn() {
  setVisible(false)
  await nextTick()
  setVisible(true)
  await nextTick()
}

function start() {
  syncNow = vi.fn().mockResolvedValue({ ok: true })
  useSyncStore().syncNow = syncNow as never
  scope = effectScope()
  scope.run(() => (syncPlugin as unknown as () => void)())
}

beforeEach(async () => {
  await resetState()
  // Only the interval: faking the other timers would stall IndexedDB.
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  setOnline(true)
  useAuthStore().token = 'token'
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('automatic sync', () => {
  it('runs when the app is opened', () => {
    start()
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('runs when returning to the app, but not on every quick switch', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    start()
    syncNow.mockClear()

    now.mockReturnValue(1_000_000 + 29_999)
    await leaveAndReturn()
    expect(syncNow).not.toHaveBeenCalled()

    now.mockReturnValue(1_000_000 + 30_000)
    await leaveAndReturn()
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('leaves an outstanding first sync to the login page', async () => {
    useAuthStore().initialSyncPending = true
    start()
    await leaveAndReturn()
    expect(syncNow).not.toHaveBeenCalled()
  })

  it('runs every five minutes', () => {
    start()
    syncNow.mockClear()
    vi.advanceTimersByTime(FIVE_MINUTES - 1)
    expect(syncNow).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(syncNow).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(FIVE_MINUTES)
    expect(syncNow).toHaveBeenCalledTimes(2)
  })

  it('pauses offline and catches up as soon as the connection is back', async () => {
    start()
    syncNow.mockClear()
    setOnline(false)
    await nextTick()
    vi.advanceTimersByTime(FIVE_MINUTES)
    expect(syncNow).not.toHaveBeenCalled()

    setOnline(true)
    await nextTick()
    expect(syncNow).toHaveBeenCalledTimes(1)
  })

  it('does nothing for guests', () => {
    useAuthStore().token = null
    start()
    vi.advanceTimersByTime(FIVE_MINUTES)
    expect(syncNow).not.toHaveBeenCalled()
  })

  it('does not start while another sync is running', () => {
    start()
    syncNow.mockClear()
    useSyncStore().isSyncing = true
    vi.advanceTimersByTime(FIVE_MINUTES)
    expect(syncNow).not.toHaveBeenCalled()
  })

  it('restores the date of the last sync', () => {
    localStorage.setItem('basixmacro.sync', '2026-03-10T12:00:00.000Z')
    start()
    expect(useSyncStore().lastSyncedAt).toBe('2026-03-10T12:00:00.000Z')
  })

  it('updates the number of pending changes after every local write', async () => {
    start()
    await db.food_items.add(makeFood({ sync_status: 'local' }))
    await vi.waitFor(() => expect(useSyncStore().pendingCount).toBe(1))
    await db.food_items.update('food-1', { sync_status: 'synced' })
    await vi.waitFor(() => expect(useSyncStore().pendingCount).toBe(0))
  })
})
