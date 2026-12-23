import { describe, expect, it } from 'vitest'
import { pageHeader, registerPageHeader } from '../app/utils/pageHeader'

describe('page header registry', () => {
  it('keeps each page to its own path and cleans up on leaving', () => {
    const diary = { fallback: '/' }
    const food = { fallback: '/food' }
    const leaveDiary = registerPageHeader('/diary/add', diary)
    // The next page sets up before the previous one is gone.
    const leaveFood = registerPageHeader('/food/add', food)
    expect(pageHeader('/food/add')).toEqual(food)
    leaveDiary()
    expect(pageHeader('/diary/add')).toBeUndefined()
    expect(pageHeader('/food/add')).toEqual(food)
    leaveFood()
    expect(pageHeader('/food/add')).toBeUndefined()
  })

  it('does not let a page that is gone remove a newer one for the same path', () => {
    const first = registerPageHeader('/food/add', { fallback: '/food' })
    const second = registerPageHeader('/food/add', { fallback: '/recipes' })
    first()
    expect(pageHeader('/food/add')?.fallback).toBe('/recipes')
    second()
  })
})
