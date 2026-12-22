import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useAdminUsers } from '../app/composables/useAdminUsers'
import { useApi } from '../app/composables/useApi'
import { useAuthStore } from '../app/stores/auth'

mockNuxtImport('useRuntimeConfig', () => () => ({ public: { apiBase: 'http://api.test/api' }, app: { baseURL: '/' } }))

const fetchMock = vi.fn<typeof fetch>()
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

beforeEach(() => {
  setActivePinia(createPinia())
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  useAuthStore().token = 'secret'
})

describe('useApi requests', () => {
  it('sends the token and the query to the configured API', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [] }))
    expect(await useApi().get('/global-foods', { q: 'apfel' })).toEqual({ data: [] })

    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('http://api.test/api/global-foods?q=apfel')
    expect(new Headers(init!.headers).get('authorization')).toBe('Bearer secret')
  })

  it('ends the session on 401', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'Unauthenticated.' }))
    await expect(useApi().post('/sync', {})).rejects.toEqual({ status: 401, message: 'Unauthenticated.' })
    expect(useAuthStore()).toMatchObject({ isAuthenticated: false, sessionExpired: true })
  })

  it('ignores a late 401 that belongs to an earlier session', async () => {
    fetchMock.mockImplementation(async () => {
      useAuthStore().token = 'new-login'
      return json(401, { message: 'Unauthenticated.' })
    })
    await expect(useApi().post('/sync', {})).rejects.toMatchObject({ status: 401 })
    expect(useAuthStore()).toMatchObject({ token: 'new-login', sessionExpired: false })
  })

  it.each([403, 422, 500])('keeps the session on %d', async (status) => {
    fetchMock.mockResolvedValue(json(status, { message: 'Nein' }))
    await expect(useApi().post('/sync', {})).rejects.toEqual({ status, message: 'Nein' })
    expect(useAuthStore().isAuthenticated).toBe(true)
  })

  it('keeps the session when offline', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(useApi().post('/sync', {})).rejects.toMatchObject({ status: null })
    expect(useAuthStore().isAuthenticated).toBe(true)
  })
})

describe('ending sessions', () => {
  it('ends the other sessions and keeps this one', async () => {
    fetchMock.mockResolvedValue(json(200, { revoked: 2 }))
    expect(await useAuthStore().endOtherSessions()).toBe(2)

    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('http://api.test/api/auth/other-sessions')
    expect(init!.method).toBe('DELETE')
    expect(useAuthStore().isAuthenticated).toBe(true)
  })

  it('ends the sessions of a user as admin', async () => {
    fetchMock.mockResolvedValue(json(200, { revoked: 1 }))
    expect(await useAdminUsers().endUserSessions(7)).toBe(1)
    expect(String(fetchMock.mock.calls[0]![0])).toBe('http://api.test/api/admin/users/7/sessions')
  })
})
