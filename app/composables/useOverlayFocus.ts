import type { Ref } from 'vue'
import { FocusTrap, pushDismiss } from '@dodlhuat/basix/js/a11y.js'

/**
 * Focus trap, focus return, scroll lock, and closing by Escape or "back" for every overlay
 * (sheet, dialog, quick menu). `initialFocus` is a selector inside the container.
 */
export function useOverlayFocus(open: Ref<boolean>, container: Ref<HTMLElement | null>, close: () => void, initialFocus?: () => string | undefined) {
  let trap: FocusTrap | null = null
  let release: (() => void) | null = null
  let unregister: (() => void) | null = null

  function teardown(): void {
    if (!trap) return
    release?.()
    unregister?.()
    trap.deactivate()
    trap = null
  }

  watch(open, async (isOpen) => {
    if (!isOpen) return teardown()
    await nextTick()
    if (!open.value || !container.value) return
    trap = new FocusTrap(container.value, { initialFocus: initialFocus?.() })
    trap.activate()
    release = pushDismiss(() => close())
    unregister = pushOverlay(close)
  }, { flush: 'post', immediate: true })

  onBeforeUnmount(teardown)
}
