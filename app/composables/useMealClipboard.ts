import type { DiaryEntryWithName } from '~/stores/diary'
import { toClipboardItem, type ClipboardItem, type MealType } from '../utils/mealClipboard'

/**
 * Shared copy / paste / undo actions for meal sections (dashboard + diary/[date]).
 * The "just pasted" state lives in `useState`, so it is the same on both pages.
 */
export function useMealClipboard(date: Ref<string>) {
  const clipboard = useMealClipboardStore()
  const diaryStore = useDiaryStore()
  const { t } = useI18n()
  const { showToast } = useToast()

  const { offerUndo } = useUndo()

  const pastedMeal = useState<MealType | null>('mealPasted', () => null)
  const pastingMeal = ref<MealType | null>(null)
  let pulseTimer: ReturnType<typeof setTimeout> | undefined

  const mealLabel = (type: MealType) => t(`meal.${type}`)

  function isSource(type: MealType): boolean {
    return clipboard.source?.date === date.value && clipboard.source?.mealType === type
  }

  function copy(entries: DiaryEntryWithName[], type: MealType): void {
    if (!entries.length) return
    clipboard.copyMeal(entries, date.value, type)
    showToast(t('mealClipboard.copiedToast', { meal: mealLabel(type), n: entries.length }))
  }

  async function insert(items: ClipboardItem[], type: MealType): Promise<void> {
    if (pastingMeal.value || !items.length) return
    pastingMeal.value = type
    const target = date.value
    try {
      const { ids, skipped } = await diaryStore.pasteEntries(items, target, type)
      if (ids.length === 0) {
        showToast(t('mealClipboard.nothingPasted'), 'error')
        return
      }
      const message = skipped > 0
        ? t('mealClipboard.pastedSkippedToast', { n: ids.length, skipped })
        : t('mealClipboard.pastedToast', { n: ids.length })
      offerUndo(message, t('mealClipboard.undone'), () => diaryStore.removeEntries(ids, target))

      pastedMeal.value = type
      clearTimeout(pulseTimer)
      pulseTimer = setTimeout(() => { pastedMeal.value = null }, 1000)
    } finally {
      pastingMeal.value = null
    }
  }

  const paste = (type: MealType) => insert(clipboard.items, type)

  /** What was logged for this meal the day before, e.g. to offer "same as yesterday". */
  function previousMeal(type: MealType): DiaryEntryWithName[] {
    return diaryStore.previousDayEntries.filter(e => e.meal_type === type)
  }

  const repeatPreviousMeal = (type: MealType) => insert(previousMeal(type).map(toClipboardItem), type)

  /** Deletes a diary entry immediately and offers undo via the shared undo bar. */
  async function deleteEntryWithUndo(entry: { id: string; food_item_name: string; is_quick_add?: boolean }): Promise<void> {
    const target = date.value
    await diaryStore.deleteEntry(entry.id)
    offerUndo(t('entry.deleted', { name: entryLabel(entry, t) }), t('entry.restored'), () => diaryStore.restoreEntry(entry.id, target))
  }

  return {
    clipboard, pastedMeal, pastingMeal,
    isSource, copy, paste, previousMeal, repeatPreviousMeal, deleteEntryWithUndo,
  }
}
