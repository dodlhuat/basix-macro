import { db, resetState } from './helpers/db'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises, mount } from '@vue/test-utils'
import OnboardingPage from '../app/pages/onboarding.vue'
import { useAuthStore } from '../app/stores/auth'
import { useSyncStore } from '../app/stores/sync'

const { post, replace } = vi.hoisted(() => ({ post: vi.fn(), replace: vi.fn() }))
mockNuxtImport('useApi', () => () => ({ post }))
mockNuxtImport('useRouter', () => () => ({ replace }))
mockNuxtImport('definePageMeta', () => () => {})
mockNuxtImport('useNuxtApp', () => () => ({ vueApp: { component: () => ({ template: '<a><slot /></a>' }) } }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key, locale: { value: 'de' } }) }))

function login() {
  const store = useAuthStore()
  store.token = 'token'
  store.user = { id: 1, name: 'Test', email: 'test@example.com', role: 'user' }
  return store
}

function mountPage() {
  return mount(OnboardingPage, {
    global: {
      mocks: { $t: (key: string) => key, $rt: (key: string) => key, $tm: () => ['1', '2', '3', '4'] },
      stubs: { AppIcon: true, NuxtLink: { template: '<a><slot /></a>' } },
    },
  })
}

async function complete(page: ReturnType<typeof mountPage>) {
  const vm = page.vm as unknown as { form: Record<string, unknown>, finish: () => Promise<void> }
  Object.assign(vm.form, { name: 'Test', age: 30, height_cm: 180, weight_kg: 80 })
  await vm.finish()
  await flushPromises()
}

/** The page does not wait for the upload, so the tests have to. */
async function uploaded() {
  await vi.waitFor(() => {
    expect(post).toHaveBeenCalled()
    expect(useSyncStore().isSyncing).toBe(false)
  })
}

beforeEach(async () => {
  await resetState()
  replace.mockReset()
  post.mockReset()
  post.mockResolvedValue({ server_time: '2026-03-10T12:00:00.000Z', push_results: { profile: { status: 'applied' } }, changes: {} })
})

describe('onboarding page', () => {
  it('uploads the new profile right away for a logged-in user', async () => {
    login()
    await complete(mountPage())

    expect(replace).toHaveBeenCalledWith('/')
    await uploaded()
    const [path, body] = post.mock.calls[0]!
    expect(path).toBe('/sync')
    expect(body.profile).toMatchObject({ name: 'Test', weight_kg: 80 })
    expect(body.tables.weight_entries).toHaveLength(1)
    expect((await db.users.toArray())[0]!.sync_status).toBe('synced')
  })

  it('opens the dashboard even if the upload fails, and keeps the profile for the next sync', async () => {
    login()
    post.mockRejectedValue({ status: null, message: '' })
    await complete(mountPage())

    expect(replace).toHaveBeenCalledWith('/')
    await uploaded()
    expect((await db.users.toArray())[0]!.sync_status).toBe('local')
  })

  it('sends nothing for guests', async () => {
    await complete(mountPage())
    expect(replace).toHaveBeenCalledWith('/')
    expect(post).not.toHaveBeenCalled()
  })

  it('tells logged-in users why they are here, and offers a logout instead of the login link', async () => {
    login()
    const page = mountPage()
    expect(page.text()).toContain('onboarding.signedInAs')
    expect(page.text()).not.toContain('onboarding.hasAccountLink')

    await page.findAll('button').find(b => b.text() === 'settings.account.logoutButton')!.trigger('click')
    expect(useAuthStore().isAuthenticated).toBe(false)
    expect(page.text()).toContain('onboarding.hasAccountLink')
  })
})
