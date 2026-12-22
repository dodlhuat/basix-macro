const SKIP_PATHS = ['/onboarding', '/login', '/forgot-password', '/reset-password', '/privacy']

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const authStore = useAuthStore()
  // Logged in, but the first sync never succeeded: the account may already have a profile,
  // so onboarding would risk creating a second one. The login page retries the sync.
  const awaitingFirstSync = authStore.isAuthenticated && authStore.initialSyncPending

  // Opened by its address, the path can end in a slash.
  const path = to.path.replace(/(?<=.)\/$/, '')
  const userStore = useUserStore()

  if (SKIP_PATHS.includes(path) && !(awaitingFirstSync && path === '/onboarding')) {
    // The privacy page shows the menu only to people with a profile.
    if (path === '/privacy' && !userStore.isOnboarded) await userStore.loadUser()
    return
  }

  if (!userStore.isOnboarded) {
    await userStore.loadUser()
  }

  if (!userStore.isOnboarded) {
    return navigateTo(awaitingFirstSync ? '/login' : '/onboarding')
  }
})
