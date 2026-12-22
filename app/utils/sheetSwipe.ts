/** A downward drag on a sheet's handle or header, measured at release. */
export interface SheetDrag {
  /** Pixels below the starting point. */
  distance: number
  /** Pixels per millisecond over the last moments; negative means upwards. */
  velocity: number
  /** Height of the sheet. */
  height: number
}

const MIN_DISTANCE = 16
const MAX_THRESHOLD = 120
const FLICK_VELOCITY = 0.5
const RETURN_VELOCITY = -0.2

/** Close on a fast flick, or when dragged far enough and not on the way back up. */
export function shouldDismissSheet({ distance, velocity, height }: SheetDrag): boolean {
  if (distance < MIN_DISTANCE || velocity <= RETURN_VELOCITY) return false
  return velocity >= FLICK_VELOCITY || distance >= Math.min(MAX_THRESHOLD, height / 3)
}
