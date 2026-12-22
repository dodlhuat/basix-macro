import { makeUser, resetState } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import LoginPage from '../app/pages/login.vue'
import { useAuthStore } from '../app/stores/auth'

const { post, navigateTo } = vi.hoisted(() => ({ post: vi.fn(), navigateTo: vi.fn() }))
mockNuxtImport('useApi', () => () => ({ post }))
mockNuxtImport('navigateTo', () => navigateTo)
mockNuxtImport('definePageMeta', () => () => {})
// NuxtLink needs a running Nuxt app; a plain link is enough here.
mockNuxtImport('useNuxtApp', () => () => ({ vueApp: { component: () => ({ template: '<a><slot /></a>' }) } }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key, locale: { value: 'de' } }) }))

const synced = (profile: unknown) => ({ server_time: '2026-03-10T12:00:00.000Z', push_results: {}, changes: { profile } })
const serverError = { status: 500, response: { status: 500 } }
let syncResults: (() => Promise<unknown>)[]

function mountPage() {
  return mount(LoginPage, {
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { AppIcon: true, NuxtLink: { template: '<a><slot /></a>' }, Transition: false },
    },
  })
}

/** Dexie resolves over several macrotasks, so poll instead of flushing once. */
const consentBox = (page: ReturnType<typeof mountPage>) => page.find('.health-consent input')
async function submit(page: ReturnType<typeof mountPage>) {
  // Not there when the button only retries the sync.
  if (consentBox(page).exists()) await consentBox(page).setValue(true)
  await page.find('form').trigger('submit')
  await settled(page)
}
async function settled(page: ReturnType<typeof mountPage>) {
  await vi.waitFor(() => expect(page.find('.login__submit').classes()).not.toContain('is-loading'))
  await flushPromises()
}
const count = (path: string) => post.mock.calls.filter(c => c[0] === path).length

beforeEach(async () => {
  await resetState()
  navigateTo.mockReset()
  post.mockReset()
  post.mockImplementation((path: string) => {
    if (path === '/auth/login') return Promise.resolve({ token: 'token', user: { id: 1, name: 'T', email: 't@example.com', role: 'user' } })
    if (path === '/sync') return syncResults.shift()!()
    return Promise.resolve()
  })
})

describe('login page', () => {
  it('sends nothing without the consent and says so at the checkbox', async () => {
    const page = mountPage()
    await page.find('form').trigger('submit')
    await flushPromises()

    expect(post).not.toHaveBeenCalled()
    expect(consentBox(page).attributes('aria-invalid')).toBe('true')
    expect(page.find('[role=alert]').text()).toBe('auth.consent.required')

    await consentBox(page).setValue(true)
    expect(page.find('[role=alert]').exists()).toBe(false)
  })

  it('sends the consent along with the login', async () => {
    syncResults = [() => Promise.resolve(synced(makeUser()))]
    await submit(mountPage())
    expect(post).toHaveBeenCalledWith('/auth/login', expect.objectContaining({ health_consent: true }))
  })

  it('retries the sync without asking for the consent again', async () => {
    const authStore = useAuthStore()
    authStore.token = 'token'
    authStore.initialSyncPending = true
    syncResults = [() => Promise.reject(serverError), () => Promise.resolve(synced(makeUser()))]
    const page = mountPage()
    await vi.waitFor(() => expect(page.find('.login__submit').text()).toBe('auth.syncRetry'))
    await settled(page)
    expect(consentBox(page).exists()).toBe(false)

    await submit(page)
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('/')
    expect(count('/auth/login')).toBe(0)
  })

  it('opens the dashboard when the account has a profile', async () => {
    syncResults = [() => Promise.resolve(synced(makeUser()))]
    await submit(mountPage())
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('/')
  })

  it('opens onboarding when the account has no profile', async () => {
    syncResults = [() => Promise.resolve(synced(null))]
    await submit(mountPage())
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('/onboarding')
  })

  it('offers a retry when the first sync fails, without logging in again', async () => {
    syncResults = [() => Promise.reject(serverError), () => Promise.resolve(synced(makeUser()))]
    const page = mountPage()
    await submit(page)

    expect(navigateTo).not.toHaveBeenCalled()
    expect(page.find('[role=alert]').text()).toBe('auth.syncError')
    expect(page.find('.login__submit').text()).toBe('auth.syncRetry')

    await submit(page)
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('/')
    expect(count('/auth/login')).toBe(1)
  })

  it('goes back to a normal login once the credentials are edited', async () => {
    syncResults = [() => Promise.reject(serverError)]
    const page = mountPage()
    await submit(page)
    await page.find('#login-email').setValue('other@example.com')

    expect(page.find('[role=alert]').exists()).toBe(false)
    expect(page.find('.login__submit').text()).toBe('auth.loginButton')
  })

  it('asks for a new login when the session ends during the sync', async () => {
    syncResults = [() => { useAuthStore().clearSession(); return Promise.reject({ status: 401 }) }]
    const page = mountPage()
    await submit(page)

    expect(page.find('[role=alert]').text()).toBe('auth.sessionExpired')
    expect(page.find('.login__submit').text()).toBe('auth.loginButton')
  })

  it('shows the server message for wrong credentials', async () => {
    post.mockRejectedValue({ status: 422, message: 'Diese Zugangsdaten sind ungültig.' })
    const page = mountPage()
    await submit(page)
    expect(page.find('[role=alert]').text()).toBe('Diese Zugangsdaten sind ungültig.')
  })

  it('retries by itself when opened with an outstanding first sync', async () => {
    const authStore = useAuthStore()
    authStore.token = 'token'
    authStore.initialSyncPending = true
    syncResults = [() => Promise.resolve(synced(makeUser()))]
    mountPage()

    await vi.waitFor(() => expect(navigateTo).toHaveBeenCalledExactlyOnceWith('/'))
    expect(count('/auth/login')).toBe(0)
  })

  it('logs out when leaving after a failed sync', async () => {
    syncResults = [() => Promise.reject(serverError)]
    const page = mountPage()
    await submit(page)
    await page.find('.login__back').trigger('click')

    expect(useAuthStore().isAuthenticated).toBe(false)
    expect(count('/auth/logout')).toBe(1)
  })
})
