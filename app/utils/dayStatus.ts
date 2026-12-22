import type { DayStatus } from '../composables/useStats'

/** Each status has a shape of its own, so it never rests on colour alone. */
export const STATUS_ICON: Record<DayStatus, string> = {
  below: 'arrow_downward',
  on: 'check',
  over: 'arrow_upward',
  running: 'schedule',
  empty: 'remove',
}
