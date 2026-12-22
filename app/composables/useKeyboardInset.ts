import type { Ref } from 'vue'

/**
 * How much of a fixed overlay the on-screen keyboard covers, kept in a custom property on
 * `target` while the overlay is open. With `revealFocus` the focused field is scrolled back
 * into view after the overlay has made room.
 */
export function useKeyboardInset(open: Ref<boolean>, target: Ref<HTMLElement | null>, property: string, { revealFocus = false } = {}) {
  function fit() {
    const viewport = window.visualViewport
    if (!viewport || !target.value) return
    const covered = Math.round(window.innerHeight - viewport.height - viewport.offsetTop)
    // Small differences are the browser's own bars; a zoomed page is not a keyboard.
    const keyboard = Math.abs(viewport.scale - 1) < 0.01 && covered > 80 ? covered : 0
    target.value.style.setProperty(property, `${keyboard}px`)
    const focused = document.activeElement
    if (revealFocus && focused instanceof HTMLInputElement && target.value.contains(focused)) {
      focused.scrollIntoView({ block: 'nearest' })
    }
  }

  function follow(active: boolean) {
    const method = active ? 'addEventListener' : 'removeEventListener'
    window.visualViewport?.[method]('resize', fit)
    window.visualViewport?.[method]('scroll', fit)
  }

  watch(open, (isOpen) => {
    follow(isOpen)
    if (isOpen) fit()
  }, { flush: 'post' })

  onBeforeUnmount(() => follow(false))
}
