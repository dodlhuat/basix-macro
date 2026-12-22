/** How far back the release velocity looks. */
const VELOCITY_WINDOW_MS = 100

/**
 * Swipe down to close, for elements marked `data-sheet-drag` (handle and header, never the
 * scrolling body). The sheet follows through `--sheet-drag` and `.is-dragging`; removing
 * the class hands it back to its CSS transition, to snap back or slide out.
 */
export function useSheetSwipe(sheet: Ref<HTMLElement | null>, close: () => void, disabled: () => boolean = () => false) {
  let pointer: number | null = null
  let startY = 0
  let samples: { y: number, time: number }[] = []

  function sample(event: PointerEvent) {
    samples.push({ y: event.clientY, time: event.timeStamp })
    samples = samples.filter(s => event.timeStamp - s.time <= VELOCITY_WINDOW_MS)
  }

  function finish(event: PointerEvent, cancelled: boolean) {
    if (event.pointerId !== pointer || !sheet.value) return
    pointer = null
    sample(event)
    const first = samples[0]!
    const velocity = (event.clientY - first.y) / Math.max(1, event.timeStamp - first.time)
    const height = sheet.value.offsetHeight
    sheet.value.classList.remove('is-dragging')
    if (!cancelled && shouldDismissSheet({ distance: event.clientY - startY, velocity, height })) close()
  }

  return {
    pointerdown(event: PointerEvent) {
      const target = event.target as Element
      if (disabled() || event.button !== 0 || !target.closest('[data-sheet-drag]') || target.closest('button, input, a')) return
      pointer = event.pointerId
      startY = event.clientY
      samples = []
      sample(event)
      sheet.value?.setPointerCapture(event.pointerId)
    },
    pointermove(event: PointerEvent) {
      if (event.pointerId !== pointer || !sheet.value) return
      sample(event)
      sheet.value.classList.add('is-dragging')
      sheet.value.style.setProperty('--sheet-drag', `${Math.max(0, event.clientY - startY)}px`)
    },
    pointerup: (event: PointerEvent) => finish(event, false),
    pointercancel: (event: PointerEvent) => finish(event, true),
  }
}
