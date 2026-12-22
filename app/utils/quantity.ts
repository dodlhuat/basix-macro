/** True for a usable amount or serving count; an emptied number input yields ''. */
export function isValidQuantity(value: unknown, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= max
}
