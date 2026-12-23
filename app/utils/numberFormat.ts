/**
 * Numbers as the app shows them: decimal comma in German, point in English, no grouping,
 * and a non-breaking space between number and unit.
 */
const NBSP = '\u00a0'

const tag = (locale: string) => locale === 'en' ? 'en-US' : 'de-DE'

/** `digits` is a fixed number of decimals; without it up to two are kept. */
export function formatNumber(value: number, locale: string, digits?: number): string {
  return value.toLocaleString(tag(locale), {
    useGrouping: false,
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 2,
  })
}

export function formatUnit(value: number, unit: string, locale: string, digits?: number): string {
  return `${formatNumber(value, locale, digits)}${NBSP}${unit}`
}

/** Grams of a nutrient, to one decimal at most: "20 g", "20,5 g". */
export function formatGrams(value: number, locale: string): string {
  return formatUnit(Math.round(value * 10) / 10, 'g', locale)
}

/** "87 / 147 g" */
export function formatOfGoal(value: number, goal: number, unit: string, locale: string): string {
  return `${formatNumber(value, locale)}${NBSP}/${NBSP}${formatUnit(goal, unit, locale)}`
}

/** A change with its sign: "+0,4", "−0,4" or "±0". */
export function formatDelta(delta: number, locale: string, digits = 1): string {
  if (delta === 0) return '±0'
  return `${delta > 0 ? '+' : '−'}${formatNumber(Math.abs(delta), locale, digits)}`
}
