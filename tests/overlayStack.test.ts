import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { closeOverlayOnBack, isBackClosingOverlay, pushOverlay } from '../app/utils/overlayStack'

const component = { template: '<div />' }
const settle = () => new Promise(resolve => setTimeout(resolve, 20))
let router: Router
let release: (() => void)[]

/** Opens an overlay that closes like a real one: it unregisters itself. */
function openOverlay() {
  const close = vi.fn(() => remove())
  const remove = pushOverlay(close)
  release.push(remove)
  return close
}

async function back() {
  router.back()
  await settle()
}

beforeEach(async () => {
  release = []
  router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/a', '/b'].map(path => ({ path, component })),
  })
  closeOverlayOnBack(router)
  await router.push('/')
  await router.push('/a')
})

afterEach(() => {
  release.forEach(remove => remove())
  vi.unstubAllGlobals()
})

describe('going back with an open overlay', () => {
  it('closes the topmost one first and leaves the page only when none is open', async () => {
    const sheet = openOverlay()
    const dialog = openOverlay()

    await back()
    expect(dialog).toHaveBeenCalledTimes(1)
    expect(sheet).not.toHaveBeenCalled()
    await back()
    expect(sheet).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.path).toBe('/a')

    await back()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('stays when the overlay refuses to close, e.g. while saving', async () => {
    release.push(pushOverlay(() => {}))
    await back()
    expect(router.currentRoute.value.path).toBe('/a')
  })

  it('does not affect links inside an overlay', async () => {
    const close = openOverlay()
    await router.push('/b')
    expect(router.currentRoute.value.path).toBe('/b')
    expect(close).not.toHaveBeenCalled()
  })

  it('does not mistake a link for "back" after a leave guard has stopped one', async () => {
    let asked = false
    const removeGuard = router.beforeEach((to) => {
      if (to.path !== '/' || asked) return true
      asked = true
      return false
    })
    await back()
    expect(router.currentRoute.value.path).toBe('/a')
    openOverlay()
    expect(isBackClosingOverlay()).toBe(false)
    await router.push('/b')
    expect(router.currentRoute.value.path).toBe('/b')
    removeGuard()
  })
})

describe('scroll lock', () => {
  it('lasts until the last overlay is closed', () => {
    const closeSheet = openOverlay()
    const closeDialog = openOverlay()
    closeDialog()
    expect(document.body.style.overflow).toBe('hidden')
    closeSheet()
    expect(document.body.style.overflow).toBe('')
  })
})

describe('Android back gesture (CloseWatcher)', () => {
  it('closes the overlay, and keeps watching one that stayed open', async () => {
    const watchers: { onclose: (() => void) | null, destroy: () => void }[] = []
    vi.stubGlobal('CloseWatcher', class {
      onclose: (() => void) | null = null
      destroy = vi.fn()
      constructor() { watchers.push(this) }
    })
    let busy = true
    const remove = pushOverlay(() => { if (!busy) remove() })
    release.push(remove)

    watchers[0]!.onclose!()
    await settle()
    expect(watchers).toHaveLength(2)

    busy = false
    watchers[1]!.onclose!()
    await settle()
    expect(watchers).toHaveLength(2)
    expect(document.body.style.overflow).toBe('')
  })
})

describe('scroll lock', () => {
  it('is left alone by a popup that asks for none, and kept for the sheet below it', () => {
    const removePopup = pushOverlay(() => {}, { lockScroll: false })
    expect(document.body.style.overflow).toBe('')
    const removeSheet = pushOverlay(() => {})
    removePopup()
    expect(document.body.style.overflow).toBe('hidden')
    removeSheet()
    expect(document.body.style.overflow).toBe('')
  })
})
