import { describe, expect, it } from 'vitest'
import { useLoading } from '../app/composables/useLoading'

describe('useLoading', () => {
  it('is loading before and during the first load, and returns its result', async () => {
    const { isLoading, track } = useLoading()
    expect(isLoading.value).toBe(true)
    const result = track(async () => 'done')
    expect(isLoading.value).toBe(true)
    expect(await result).toBe('done')
    expect(isLoading.value).toBe(false)
  })

  it('waits for the latest of several loads', async () => {
    const { isLoading, track } = useLoading()
    let finish = () => {}
    const latest = () => new Promise<void>((resolve) => { finish = resolve })
    const first = track(async () => {})
    const second = track(latest)
    await first
    expect(isLoading.value).toBe(true)
    finish()
    await second
    expect(isLoading.value).toBe(false)
  })

  it('ends when loading fails', async () => {
    const { isLoading, track } = useLoading()
    await expect(track(() => Promise.reject(new Error('no database')))).rejects.toThrow('no database')
    expect(isLoading.value).toBe(false)
  })
})
