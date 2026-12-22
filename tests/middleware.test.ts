import { db, makeUser, resetState } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import type { RouteLocationNormalized } from 'vue-router'
import adminMiddleware from '../app/middleware/admin'
import onboardingMiddleware from '../app/middleware/onboarding.global'
import { useAuthStore } from '../app/stores/auth'
import { useUserStore } from '../app/stores/user'

mockNuxtImport('navigateTo', () => (path: string) => path)
mockNuxtImport('defineNuxtRouteMiddleware', () => (fn: unknown) => fn)

const at = (path: string) => ({ path }) as RouteLocationNormalized
const onboarding = (path: string) => onboardingMiddleware(at(path), at('/'))

beforeEach(resetState)

function login(state: { pending?: boolean, role?: 'admin' | 'user' } = {}) {
  const store = useAuthStore()
  store.token = 'token'
  store.user = { id: 1, name: 'T', email: 't@example.com', role: state.role ?? 'user' }
  store.initialSyncPending = state.pending ?? false
}

describe('onboarding middleware', () => {
  it('sends new guests to onboarding', async () => {
    expect(await onboarding('/')).toBe('/onboarding')
  })

  it.each(['/onboarding', '/login', '/forgot-password', '/reset-password', '/privacy'])('lets guests open %s', async (path) => {
    expect(await onboarding(path)).toBeUndefined()
  })

  it.each(['/privacy', '/privacy/'])('loads the profile for %s, which decides about the menu', async (path) => {
    await db.users.add(makeUser())
    expect(await onboarding(path)).toBeUndefined()
    expect(useUserStore().isOnboarded).toBe(true)
  })

  it('lets users with a local profile through, even if the first sync is outstanding', async () => {
    await db.users.add(makeUser())
    login({ pending: true })
    expect(await onboarding('/')).toBeUndefined()
  })

  it.each(['/', '/food', '/onboarding'])('sends %s to the login page while the first sync is outstanding', async (path) => {
    login({ pending: true })
    expect(await onboarding(path)).toBe('/login')
  })

  it('does not redirect the login page to itself', async () => {
    login({ pending: true })
    expect(await onboarding('/login')).toBeUndefined()
  })

  it('sends a synced account without a profile to onboarding', async () => {
    login()
    expect(await onboarding('/')).toBe('/onboarding')
    expect(await onboarding('/onboarding')).toBeUndefined()
  })
})

describe('admin middleware', () => {
  it('only lets admins through', () => {
    vi.clearAllMocks()
    const run = () => adminMiddleware(at('/admin/users'), at('/'))
    expect(run()).toBe('/settings')
    login()
    expect(run()).toBe('/settings')
    login({ role: 'admin' })
    expect(run()).toBeUndefined()
  })
})
