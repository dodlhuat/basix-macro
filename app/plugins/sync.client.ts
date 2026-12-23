import { useDocumentVisibility, useIntervalFn, useOnline } from '@vueuse/core'
import { liveQuery } from 'dexie'
import { countPendingChanges } from '~/composables/useSyncEngine'

const SYNC_INTERVAL_MS = 5 * 60 * 1000
/** Switching back and forth between tabs or apps must not trigger a sync every time. */
const MIN_RESUME_GAP_MS = 30 * 1000

export default defineNuxtPlugin(() => {
  const authStore = useAuthStore()
  const syncStore = useSyncStore()
  const online = useOnline()
  const visibility = useDocumentVisibility()
  let lastAttemptAt = 0

  syncStore.hydrate()

  function syncIfDue() {
    if (authStore.isAuthenticated && online.value && !syncStore.isSyncing) {
      lastAttemptAt = Date.now()
      void syncStore.syncNow()
    }
  }

  // Opening the app or coming back to it: fetch what other devices logged in the meantime and
  // send what was left behind. An outstanding first sync is retried by the login page, which
  // needs its outcome, so don't get in its way.
  function syncOnResume() {
    if (authStore.initialSyncPending || Date.now() - lastAttemptAt < MIN_RESUME_GAP_MS) return
    syncIfDue()
  }

  useIntervalFn(syncIfDue, SYNC_INTERVAL_MS)
  watch(online, isOnline => isOnline && syncIfDue())
  watch(visibility, state => state === 'visible' && syncOnResume())
  syncOnResume()

  // Keep pendingCount live: local writes (which flip rows to local/dirty) must show up in
  // the header indicator immediately, not only after the next sync run.
  void import('../../db').then(({ db }) => {
    liveQuery(() => countPendingChanges(db)).subscribe({
      next: (count) => { syncStore.pendingCount = count },
      error: () => { /* indicator is best-effort; sync itself recomputes the count */ },
    })
  })
})
