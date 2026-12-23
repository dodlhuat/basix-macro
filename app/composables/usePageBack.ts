import type { Router } from 'vue-router'

/**
 * "Back" for sub-pages: to where the user came from, or to the parent page when the
 * sub-page was opened directly (then it also leaves the history).
 */
export function goToParent(router: Router, fallback: string) {
  if (window.history.state?.back) router.back()
  else void navigateTo(fallback, { replace: true })
}

export function usePageBack(fallback: string) {
  const router = useRouter()
  return () => goToParent(router, fallback)
}
