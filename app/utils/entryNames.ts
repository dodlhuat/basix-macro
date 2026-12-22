/**
 * Names the diary store falls back to. They are stored or compared as they are, so show
 * them through `entryLabel()`, which translates them.
 */
export const QUICK_ENTRY_NAME = 'Schnelleintrag'
export const UNKNOWN_FOOD_NAME = 'Unbekanntes Lebensmittel'

export function entryLabel(entry: { food_item_name: string, is_quick_add?: boolean }, t: (key: string) => string): string {
  if (entry.is_quick_add && entry.food_item_name === QUICK_ENTRY_NAME) return t('diary.quickAdd.title')
  if (entry.food_item_name === UNKNOWN_FOOD_NAME) return t('entry.unknownFood')
  return entry.food_item_name
}
