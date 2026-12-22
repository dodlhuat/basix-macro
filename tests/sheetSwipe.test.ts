import { describe, expect, it } from 'vitest'
import { shouldDismissSheet } from '../app/utils/sheetSwipe'

const drag = (distance: number, velocity = 0, height = 600) => shouldDismissSheet({ distance, velocity, height })

describe('shouldDismissSheet', () => {
  it('snaps back below the threshold and closes from it on', () => {
    expect(drag(119)).toBe(false)
    expect(drag(120)).toBe(true)
  })

  it('needs only a third of a low sheet', () => {
    expect(drag(59, 0, 180)).toBe(false)
    expect(drag(60, 0, 180)).toBe(true)
  })

  it('closes on a fast flick before the threshold', () => {
    expect(drag(40, 0.8)).toBe(true)
    expect(drag(40, 0.3)).toBe(false)
  })

  it('ignores a tap with a jittery finger', () => {
    expect(drag(10, 2)).toBe(false)
  })

  it('stays open when the finger is moving back up', () => {
    expect(drag(300, -0.5)).toBe(false)
  })
})
