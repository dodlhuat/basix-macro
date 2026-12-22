/** Days between two YYYY-MM-DD dates, unaffected by daylight saving time. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** Position of a date in a range, from 0 to 1, so that gaps between entries stay visible. */
export function datePosition(date: string, from: string, to: string): number {
  const span = daysBetween(from, to)
  return span > 0 ? daysBetween(from, date) / span : 0.5
}

/** Up to `count` evenly spread dates including both ends, for axis labels. */
export function axisDates(from: string, to: string, count: number): string[] {
  const span = daysBetween(from, to)
  const steps = Math.min(Math.max(count - 1, 1), span)
  if (span <= 0) return [from]
  return Array.from({ length: steps + 1 }, (_, i) => {
    const date = new Date(`${from}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + Math.round((i * span) / steps))
    return date.toISOString().slice(0, 10)
  })
}

/** Round values (1, 2, 2.5 or 5 times a power of ten) that enclose the range. */
export function axisValues(min: number, max: number, count = 4): number[] {
  const rough = (max - min || Math.abs(max) || 1) / Math.max(count - 1, 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map(f => f * power).find(s => s >= rough - 1e-9)!
  const first = Math.floor(min / step + 1e-9)
  const last = Math.max(Math.ceil(max / step - 1e-9), first + 1)
  return Array.from({ length: last - first + 1 }, (_, i) => +((first + i) * step).toFixed(6))
}
