const SKIP_PATHS = ['/onboarding', '/login', '/forgot-password', '/reset-password']

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const authStore = useAuthStore()
  // Logged in, but the first sync never succeeded: the account may already have a profile,
  // so onboarding would risk creating a second one. The login page retries the sync.
  const awaitingFirstSync = authStore.isAuthenticated && authStore.initialSyncPending

  if (SKIP_PATHS.includes(to.path) && !(awaitingFirstSync && to.path === '/onboarding')) return

  const userStore = useUserStore()
  if (!userStore.isOnboarded) {
    await userStore.loadUser()
  }

  if (!userStore.isOnboarded) {
    return navigateTo(awaitingFirstSync ? '/login' : '/onboarding')
  }
})
