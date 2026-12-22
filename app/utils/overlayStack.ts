import type { Router } from 'vue-router'

/** Minimal typing for the CloseWatcher API (Chromium only, not in TypeScript's DOM lib). */
interface CloseWatcherLike {
  onclose: (() => void) | null
  destroy: () => void
}

interface Overlay {
  close: () => void
  lockScroll: boolean
  watcher: CloseWatcherLike | null
}

/** Open sheets, dialogs and menus; the last one is on top. */
const overlays: Overlay[] = []

/**
 * On Android, a CloseWatcher receives the back gesture before the browser navigates. That
 * matters on the first page of the installed app, where going back would close the app.
 */
function watchBackGesture(overlay: Overlay): void {
  const Watcher = (window as unknown as { CloseWatcher?: new () => CloseWatcherLike }).CloseWatcher
  if (!Watcher) return
  const watcher = new Watcher()
  watcher.onclose = () => {
    overlay.watcher = null
    overlay.close()
    // A busy dialog stays open and needs a new watcher, since each one fires only once.
    setTimeout(() => {
      if (overlays.includes(overlay) && !overlay.watcher) watchBackGesture(overlay)
    })
  }
  overlay.watcher = watcher
}

function applyScrollLock(): void {
  document.body.style.overflow = overlays.some(overlay => overlay.lockScroll) ? 'hidden' : ''
}

/**
 * Registers an open overlay and locks scrolling; the returned function undoes both.
 * Small popups that close on scrolling pass `lockScroll: false`.
 */
export function pushOverlay(close: () => void, { lockScroll = true } = {}): () => void {
  const overlay: Overlay = { close, lockScroll, watcher: null }
  overlays.push(overlay)
  watchBackGesture(overlay)
  applyScrollLock()

  return () => {
    const index = overlays.indexOf(overlay)
    if (index === -1) return
    overlays.splice(index, 1)
    overlay.watcher?.destroy()
    applyScrollLock()
  }
}

let isHistoryNavigation = false

/**
 * The running navigation is a "back" that will only close an overlay. `onBeforeRouteLeave`
 * guards run before closeOverlayOnBack() and must let such a navigation pass.
 */
export const isBackClosingOverlay = () => isHistoryNavigation && overlays.length > 0

/**
 * Going back (or forward) with an open overlay closes the topmost one and stays on the page.
 * Links and `navigateTo` inside an overlay are not affected.
 */
export function closeOverlayOnBack(router: Router): void {
  router.options.history.listen(() => { isHistoryNavigation = true })
  // Also called for navigations that a guard has stopped.
  router.afterEach(() => { isHistoryNavigation = false })

  router.beforeEach(() => {
    if (!isBackClosingOverlay()) return true
    overlays.at(-1)!.close()
    return false
  })
}
