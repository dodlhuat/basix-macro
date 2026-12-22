import type { Ref } from 'vue'
import { FocusTrap, pushDismiss } from '@dodlhuat/basix/js/a11y.js'

/**
 * Focus trap, Escape, focus return and scroll lock for an overlay that is shown with a class
 * (sheet, quick menu). `initialFocus` is a selector inside the container.
 */
export function useOverlayFocus(open: Ref<boolean>, container: Ref<HTMLElement | null>, close: () => void, initialFocus?: () => string | undefined) {
  let trap: FocusTrap | null = null
  let release: (() => void) | null = null

  function teardown(): void {
    if (!trap) return
    release?.()
    trap.deactivate()
    trap = null
    document.body.style.overflow = ''
  }

  watch(open, async (isOpen) => {
    if (!isOpen) return teardown()
    await nextTick()
    if (!open.value || !container.value) return
    document.body.style.overflow = 'hidden'
    trap = new FocusTrap(container.value, { initialFocus: initialFocus?.() })
    trap.activate()
    release = pushDismiss(() => close())
  }, { flush: 'post', immediate: true })

  onBeforeUnmount(teardown)
}
