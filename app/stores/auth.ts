import { defineStore } from 'pinia'
import type { SyncOutcome } from '~/composables/useSyncEngine'

export interface AuthUser {
  id: number
  name: string
  email: string
  role: 'admin' | 'user'
}

const STORAGE_KEY = 'basixmacro.auth'
const EXPIRED_KEY = 'basixmacro.session-expired'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const user = ref<AuthUser | null>(null)
  // True from login until the first sync of this session succeeds. Until then we don't
  // know whether the account already has a profile (see onboarding.global.ts).
  const initialSyncPending = ref(false)
  // The server ended the session (as opposed to a logout by the user), so changes are no
  // longer uploaded. Kept across reloads until the user logs in again or dismisses it.
  const sessionExpired = ref(false)

  const isAuthenticated = computed(() => token.value !== null)
  const isAdmin = computed(() => user.value?.role === 'admin')

  function persist() {
    if (!import.meta.client) return
    if (token.value && user.value) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        token: token.value,
        user: user.value,
        initialSyncPending: initialSyncPending.value,
      }))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  function setSessionExpired(expired: boolean) {
    sessionExpired.value = expired
    if (!import.meta.client) return
    if (expired) localStorage.setItem(EXPIRED_KEY, '1')
    else localStorage.removeItem(EXPIRED_KEY)
  }

  function hydrate() {
    if (!import.meta.client) return
    sessionExpired.value = localStorage.getItem(EXPIRED_KEY) !== null
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw) as { token: string, user: AuthUser, initialSyncPending?: boolean }
      token.value = parsed.token
      user.value = parsed.user
      initialSyncPending.value = parsed.initialSyncPending ?? false
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  /** The backend no longer accepts the token (401). */
  function expireSession() {
    clearSession()
    setSessionExpired(true)
  }

  /** The user chose to go on without an account. */
  function dismissSessionExpired() {
    setSessionExpired(false)
  }

  /** Clears the local session without calling the backend. */
  function clearSession() {
    token.value = null
    user.value = null
    initialSyncPending.value = false
    persist()
  }

  function markInitialSyncDone() {
    if (!initialSyncPending.value) return
    initialSyncPending.value = false
    persist()
  }

  /**
   * Resolves with the outcome of the initial sync if `awaitSync` is set, otherwise with
   * `null`. A failed sync does not reject: the login itself succeeded at that point.
   * `healthConsent`: the user ticked the consent to store health data; the server refuses
   * accounts that never gave it.
   */
  async function login(email: string, password: string, options: { awaitSync?: boolean, healthConsent?: boolean } = {}): Promise<SyncOutcome | null> {
    const { post } = useApi()
    const response = await post<{ token: string, user: AuthUser }>('/auth/login', {
      email,
      password,
      health_consent: options.healthConsent ?? false,
    })
    token.value = response.token
    user.value = response.user
    initialSyncPending.value = true
    persist()
    setSessionExpired(false)

    // Upload/merge whatever this device already has locally, then pull the rest of the account's data.
    // Fire-and-forget by default so callers (e.g. settings' login form) get instant UI
    // feedback without waiting on a full sync — but the pre-onboarding login screen needs
    // to know whether a profile came down before deciding where to navigate, so it awaits.
    const syncStore = useSyncStore()
    const syncPromise = syncStore.syncNow({ full: true })
    if (options.awaitSync) return await syncPromise
    void syncPromise
    return null
  }

  /** Logs out every device except this one; returns how many sessions were ended. */
  async function endOtherSessions(): Promise<number> {
    const { delete: del } = useApi()
    return (await del<{ revoked: number }>('/auth/other-sessions')).revoked
  }

  /**
   * Deletes the account with everything stored on the server and ends the session. The data
   * on this device stays; use `userStore.resetAllData()` afterwards to delete it as well.
   * Rejects if the server refuses (422 wrong password, 409 last admin).
   */
  async function deleteAccount(password: string): Promise<void> {
    const { delete: del } = useApi()
    await del('/auth/account', { password })
    clearSession()
    setSessionExpired(false)
    useSyncStore().reset()
  }

  async function logout(): Promise<void> {
    const { post } = useApi()
    // The request picks up the token synchronously, so the local session can end right away,
    // regardless of whether (or when) the backend answers.
    const request = post('/auth/logout')
    clearSession()
    try {
      await request
    } catch {
      // Best effort: the user is logged out locally either way.
    }
  }

  /** Always resolves (the backend never reveals whether the email exists). */
  async function requestPasswordReset(email: string): Promise<void> {
    const { post } = useApi()
    await post('/auth/forgot-password', { email })
  }

  async function confirmPasswordReset(token: string, email: string, password: string): Promise<void> {
    const { post } = useApi()
    await post('/auth/reset-password', { token, email, password })
  }

  return {
    token,
    user,
    isAuthenticated,
    isAdmin,
    initialSyncPending,
    sessionExpired,
    hydrate,
    login,
    logout,
    endOtherSessions,
    deleteAccount,
    clearSession,
    expireSession,
    dismissSessionExpired,
    markInitialSyncDone,
    requestPasswordReset,
    confirmPasswordReset,
  }
})
