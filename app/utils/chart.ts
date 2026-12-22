/** Index of the value closest to `target`; `positions` ascend. -1 if there are none. */
export function nearestIndex(positions: number[], target: number): number {
  let low = 0
  let high = positions.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (positions[mid]! < target) low = mid + 1
    else high = mid
  }
  if (low > 0 && target - positions[low - 1]! <= positions[low]! - target) return low - 1
  return positions.length ? low : -1
}

/** Cuts a series where `isGap` says two neighbours should not be joined by a line. */
export function splitAtGaps<T>(items: T[], isGap: (a: T, b: T) => boolean): T[][] {
  const runs: T[][] = []
  items.forEach((item, i) => {
    if (i === 0 || isGap(items[i - 1]!, item)) runs.push([item])
    else runs.at(-1)!.push(item)
  })
  return runs
}

/**
 * Places axis labels of the given width inside `[min, max]` and drops those that would
 * touch a neighbour. The first and the last always stay.
 */
export function fitLabels<T extends { x: number }>(labels: T[], width: number, min: number, max: number, gap = 6): T[] {
  const placed = labels.map(l => ({ ...l, x: Math.min(Math.max(l.x, min + width / 2), max - width / 2) }))
  const last = placed.at(-1)
  if (!last || placed.length === 1) return placed
  const kept: T[] = []
  for (const label of placed.slice(0, -1)) {
    const previous = kept.at(-1)
    if (previous && label.x - previous.x < width + gap) continue
    if (last.x - label.x < width + gap) continue
    kept.push(label)
  }
  return [...kept, last]
}
