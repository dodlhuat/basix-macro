import { summarizeAdded, type AddedEntry } from '../utils/addVisit'

interface Visit {
  id: string
  entries: AddedEntry[]
  /** Query parameters that open a sheet have been acted on. */
  opened: boolean
}

/**
 * What has been logged during one visit of diary/add. The visit is tied to its history
 * entry, so it survives the round trip to the scanner or the new-food form and starts
 * fresh when the page is opened again.
 */
export function useAddVisit() {
  const visit = useState<Visit>('addVisit', () => ({ id: '', entries: [], opened: false }))

  function start(): void {
    if (window.history.state?.addVisit === visit.value.id && visit.value.id) return
    visit.value = { id: crypto.randomUUID(), entries: [], opened: false }
    window.history.replaceState({ ...window.history.state, addVisit: visit.value.id }, '')
  }

  function record(added: AddedEntry[]): void {
    visit.value.entries.push(...added)
  }

  function forget(ids: string[]): void {
    visit.value.entries = visit.value.entries.filter(entry => !ids.includes(entry.id))
  }

  const summary = computed(() => summarizeAdded(visit.value.entries))

  return { visit, summary, start, record, forget }
}
