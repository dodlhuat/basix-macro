import { describe, it, expect, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'

describe('useHeaderActions', () => {
  it('moves the action into the header from the desktop breakpoint on, and back', async () => {
    let change: (e: { matches: boolean }) => void = () => {}
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
      addEventListener: (_: string, listener: typeof change) => { change = listener },
    } as unknown as MediaQueryList)
    const { useHeaderActions, useHeaderActionsTarget } = await import('../app/composables/useHeaderActions')
    const slot = document.createElement('div')

    await effectScope().run(async () => {
      const { inHeader, to } = useHeaderActions()
      const setTarget = useHeaderActionsTarget()

      // Wide, but no header to move into: stays on <body>.
      change({ matches: true })
      expect(to.value).toBe('body')

      setTarget(slot)
      expect(inHeader.value).toBe(true)
      expect(to.value).toBe(slot)

      change({ matches: false })
      await nextTick()
      expect(to.value).toBe('body')
    })
  })
})
