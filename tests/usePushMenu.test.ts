import { beforeEach, expect, it, vi } from 'vitest'

// Regression test: Basix marks the closed menu `inert`, but on desktop the same element is
// the permanent sidebar and must stay clickable.
const menu = vi.hoisted(() => ({ open: false }))
vi.mock('@dodlhuat/basix/js/push-menu.js', () => ({
  PushMenu: {
    init: () => { throw new Error('.navigation not found') },
    isOpen: () => menu.open,
    close: () => { menu.open = false; document.querySelector<HTMLElement>('.push-menu')!.inert = true },
  },
}))

let setDesktop: (matches: boolean) => void
const nav = () => document.querySelector<HTMLElement>('.push-menu')!

beforeEach(async () => {
  vi.resetModules()
  document.body.innerHTML = '<nav class="push-menu"></nav>'
  menu.open = false
  const query = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => query)
  setDesktop = (matches) => { query.matches = matches; query.dispatchEvent(new Event('change')) }
  const { usePushMenu } = await import('../app/composables/usePushMenu')
  await usePushMenu().initPushMenu()
})

it('keeps the closed mobile menu out of the tab order', () => {
  expect(nav().inert).toBe(true)
})

it('makes the sidebar usable on desktop, even if the overlay was open', () => {
  menu.open = true
  setDesktop(true)
  expect(menu.open).toBe(false)
  expect(nav().inert).toBe(false)
  setDesktop(false)
  expect(nav().inert).toBe(true)
})
