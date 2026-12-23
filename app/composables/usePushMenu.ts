// Keep in sync with $breakpoint-desktop in assets/scss/_variables.scss.
export const DESKTOP_QUERY = '(min-width: 1280px)'

let desktopSyncStarted = false

export function usePushMenu() {
  /**
   * Basix (>= 1.9) marks the closed menu `inert`. On desktop the very same
   * element is the permanent sidebar (see AppPushMenu.vue), which must stay
   * usable although the menu counts as "closed" there. Runs once for the app's
   * lifetime: AppPushMenu lives in app.vue and never unmounts.
   */
  async function startDesktopSync() {
    if (desktopSyncStarted) return
    desktopSyncStarted = true
    const { PushMenu } = await import('@dodlhuat/basix/js/push-menu.js')
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const sync = () => {
      // Close an open overlay first, so its Escape handler is released too.
      if (desktop.matches) PushMenu.close()
      const menu = document.querySelector<HTMLElement>('.push-menu')
      if (menu) menu.inert = !desktop.matches && !PushMenu.isOpen()
    }
    desktop.addEventListener('change', sync)
    sync()
  }

  async function initPushMenu() {
    if (import.meta.server) return
    const { PushMenu } = await import('@dodlhuat/basix/js/push-menu.js')
    try { PushMenu.init() } catch { /* .navigation not present — toggle is handled via Vue */ }
    await startDesktopSync()
  }

  async function open() {
    if (import.meta.server) return
    const { PushMenu } = await import('@dodlhuat/basix/js/push-menu.js')
    PushMenu.open()
  }

  async function close() {
    if (import.meta.server) return
    const { PushMenu } = await import('@dodlhuat/basix/js/push-menu.js')
    PushMenu.close()
  }

  async function toggle() {
    if (import.meta.server) return
    const { PushMenu } = await import('@dodlhuat/basix/js/push-menu.js')
    PushMenu.pushToggle()
  }

  return { initPushMenu, open, close, toggle }
}
