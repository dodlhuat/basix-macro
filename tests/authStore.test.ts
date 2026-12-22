import { resetState } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../app/stores/auth'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
mockNuxtImport('useApi', () => () => ({ post }))

const user = { id: 1, name: 'Test', email: 'test@example.com', role: 'user' as const }
const syncOk = { server_time: '2026-03-10T12:00:00.000Z', push_results: {}, changes: {} }

function mockApi(sync: () => Promise<unknown>) {
  post.mockImplementation((path: string) => {
    if (path === '/auth/login') return Promise.resolve({ token: 'token', user })
    if (path === '/sync') return sync()
    return Promise.resolve()
  })
}

/** What a page reload does: new store instance, state restored from localStorage. */
function reload() {
  setActivePinia(createPinia())
  const store = useAuthStore()
  store.hydrate()
  return store
}

beforeEach(async () => {
  await resetState()
  post.mockReset()
})

describe('auth store', () => {
  it('logs in, awaits the first sync and survives a reload', async () => {
    mockApi(() => Promise.resolve(syncOk))
    const outcome = await useAuthStore().login('a', 'b', { awaitSync: true })

    expect(outcome).toEqual({ ok: true })
    expect(reload()).toMatchObject({ isAuthenticated: true, isAdmin: false, initialSyncPending: false, user })
  })

  it('stays logged in when the first sync fails, and remembers that across a reload', async () => {
    mockApi(() => Promise.reject({ response: { status: 500 } }))
    const outcome = await useAuthStore().login('a', 'b', { awaitSync: true })

    expect(outcome?.ok).toBe(false)
    expect(reload()).toMatchObject({ isAuthenticated: true, initialSyncPending: true })
  })

  it('rejects and creates no session when the credentials are wrong', async () => {
    post.mockRejectedValue({ status: 422, message: 'ungültig' })
    await expect(useAuthStore().login('a', 'b')).rejects.toMatchObject({ status: 422 })
    expect(reload().isAuthenticated).toBe(false)
  })

  it('ends the local session on logout without waiting for the server', () => {
    const store = useAuthStore()
    store.token = 'token'
    store.initialSyncPending = true
    post.mockReturnValue(new Promise(() => {}))
    void store.logout()

    expect(post).toHaveBeenCalledWith('/auth/logout')
    expect(store).toMatchObject({ isAuthenticated: false, initialSyncPending: false })
  })

  it('treats a failing logout request as logged out', async () => {
    const store = useAuthStore()
    store.token = 'token'
    post.mockRejectedValue(new Error('offline'))
    await expect(store.logout()).resolves.toBeUndefined()
    expect(store.isAuthenticated).toBe(false)
  })

  it('restores sessions saved before initialSyncPending existed', () => {
    localStorage.setItem('basixmacro.auth', JSON.stringify({ token: 'token', user: { ...user, role: 'admin' } }))
    expect(reload()).toMatchObject({ isAuthenticated: true, isAdmin: true, initialSyncPending: false })
  })

  it('discards corrupt stored data', () => {
    localStorage.setItem('basixmacro.auth', '{kaputt')
    expect(reload().isAuthenticated).toBe(false)
    expect(localStorage.getItem('basixmacro.auth')).toBeNull()
  })

  it('remembers an expired session across a reload until the next login', async () => {
    const store = useAuthStore()
    store.token = 'token'
    store.expireSession()
    expect(reload()).toMatchObject({ isAuthenticated: false, sessionExpired: true })

    mockApi(() => Promise.resolve(syncOk))
    await useAuthStore().login('a', 'b')
    expect(reload().sessionExpired).toBe(false)
  })

  it('does not treat a logout as an expired session', async () => {
    const store = useAuthStore()
    store.token = 'token'
    post.mockResolvedValue(undefined)
    await store.logout()
    expect(reload().sessionExpired).toBe(false)
  })
})
