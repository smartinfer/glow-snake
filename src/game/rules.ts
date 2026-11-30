import type { GameState } from './types'
import { MILESTONE_POINTS, PROTECTION_EPSILON } from './config'

export function awardMilestones(score: number, lives: number, milestonesAwarded: number) {
  const awarded = Math.max(0, Math.floor(score / MILESTONE_POINTS) - milestonesAwarded)
  return { lives: lives + awarded, milestonesAwarded: milestonesAwarded + awarded, awarded }
}

export function isProtected(s: GameState): boolean {
  return s.protectedFor > PROTECTION_EPSILON
}
