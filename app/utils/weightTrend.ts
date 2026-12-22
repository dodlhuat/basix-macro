import type { User } from '../../db'

/**
 * Whether a weight change goes in the direction of the user's goal. When maintaining, no
 * direction is better, so a change is neutral.
 */
export function weightTrend(deltaKg: number, goal: User['goal'] | undefined): 'good' | 'bad' | 'neutral' {
  if (!deltaKg || !goal || goal === 'maintain') return 'neutral'
  const wantsGain = goal === 'lean_bulk' || goal === 'bulk'
  return (deltaKg > 0) === wantsGain ? 'good' : 'bad'
}
