import { beforeEach, expect, it, vi } from 'vitest'
import { useTheme } from '../app/composables/useTheme'

const system = (dark: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: dark }))
const current = () => document.documentElement.getAttribute('data-theme')

beforeEach(() => localStorage.clear())

it('follows the system until the user chooses', () => {
  system(true)
  useTheme().initTheme()
  expect(current()).toBe('dark')
  system(false)
  useTheme().initTheme()
  expect(current()).toBe('light')
})

it('keeps the choice of the user', () => {
  system(true)
  useTheme().initTheme()
  useTheme().toggleTheme()
  useTheme().initTheme()
  expect(current()).toBe('light')
})
