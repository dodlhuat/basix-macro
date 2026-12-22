import { db, makeEntry, makeUser, resetState } from './helpers/db'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { useDataExport } from '../app/composables/useDataExport'
import { useStreak } from '../app/composables/useStreak'
import { useStatsStore } from '../app/stores/stats'

beforeEach(async () => {
  await resetState()
  // Only Date: fake timers would stall IndexedDB.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 10, 9) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const water = { logged_at: '', created_at: '', updated_at: '', sync_status: 'synced' as const }

describe('stats store', () => {
  it('returns one row per day, including empty ones, up to today', async () => {
    await db.diary_entries.bulkAdd([makeEntry({ id: 'a' }), makeEntry({ id: 'b' }), makeEntry({ id: 'old', date: '2026-03-03' })])
    const store = useStatsStore()
    await store.loadPeriod(7)

    expect(store.days.map(d => d.date)).toEqual([
      '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10',
    ])
    expect(store.days.at(-1)).toMatchObject({ calories: 740, protein_g: 26 })
    expect(store.loggedDays).toHaveLength(1)
  })

  it('ignores deleted entries', async () => {
    await db.diary_entries.bulkAdd([makeEntry(), makeEntry({ id: 'deleted', deleted_at: '2026-03-10' })])
    await db.water_entries.bulkAdd([
      { ...water, id: 'w1', date: '2026-03-10', amount_ml: 250 },
      { ...water, id: 'w2', date: '2026-03-10', amount_ml: 500, deleted_at: '2026-03-10' },
    ])
    const activity = { name: 'Laufen', created_at: '', updated_at: '', sync_status: 'synced' as const }
    await db.activity_entries.bulkAdd([
      { ...activity, id: 'a1', date: '2026-03-10', calories_burned: 300 },
      { ...activity, id: 'a2', date: '2026-03-10', calories_burned: 200, deleted_at: '2026-03-10' },
    ])
    const store = useStatsStore()
    await store.loadPeriod(7)
    expect(store.days.at(-1)).toMatchObject({ calories: 370, water_ml: 250, burned_kcal: 300 })
  })
})

describe('useStreak', () => {
  async function streakFor(entries: Parameters<typeof makeEntry>[0][]) {
    await db.diary_entries.bulkAdd(entries.map((e, i) => makeEntry({ id: String(i), ...e })))
    let streak!: ReturnType<typeof useStreak>['streak']
    mount({ setup() { ({ streak } = useStreak()); return () => null } })
    await new Promise(resolve => setTimeout(resolve, 30))
    return streak.value
  }

  it('counts back from today until the first gap', async () => {
    expect(await streakFor([{ date: '2026-03-10' }, { date: '2026-03-09' }, { date: '2026-03-07' }])).toBe(2)
  })

  it('stays alive while today has no entry yet', async () => {
    expect(await streakFor([{ date: '2026-03-09' }, { date: '2026-03-08' }])).toBe(2)
  })

  it('ignores days with only deleted entries', async () => {
    expect(await streakFor([{ date: '2026-03-10' }, { date: '2026-03-09', deleted_at: '2026-03-09' }])).toBe(1)
  })
})

describe('CSV export', () => {
  it('writes active entries sorted by date', async () => {
    await db.diary_entries.bulkAdd([
      makeEntry({ id: 'b', date: '2026-03-02', calories_total: 100.26 }),
      makeEntry({ id: 'a', date: '2026-03-01' }),
      makeEntry({ id: 'deleted', deleted_at: '2026-03-10' }),
    ])
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await useDataExport().exportCSV()

    expect(await (createObjectURL.mock.calls[0]![0] as Blob).text()).toBe([
      'date,meal_type,calories,protein_g,carbs_g,fat_g,amount_g',
      '2026-03-01,breakfast,370.0,13.0,60.0,7.0,100',
      '2026-03-02,breakfast,100.3,13.0,60.0,7.0,100',
    ].join('\n'))
  })
})

describe('JSON export', () => {
  it('contains the profile and every table, without deleted rows', async () => {
    await db.users.add(makeUser({ name: 'Ich' }))
    await db.diary_entries.bulkAdd([makeEntry(), makeEntry({ id: 'deleted', deleted_at: '2026-03-10' })])
    await db.recipes.add({ id: 'r', name: 'Porridge', servings: 2, created_at: '', updated_at: '', sync_status: 'synced' })
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await useDataExport().exportJSON()

    const data = JSON.parse(await (createObjectURL.mock.calls[0]![0] as Blob).text())
    expect(data.profile.name).toBe('Ich')
    expect(data.diary_entries.map((e: { id: string }) => e.id)).toEqual(['entry-1'])
    expect(data.recipes).toHaveLength(1)
    // A new table must be added to the export too.
    expect(Object.keys(data).filter(k => !['exported_at', 'profile'].includes(k)).sort())
      .toEqual(db.tables.map(t => t.name).filter(n => n !== 'users').sort())
  })
})
