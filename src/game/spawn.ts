import type { GameState, RngState, SnakeId } from './types'
import { SPAWN_CANDIDATES, SPAWN_MARGIN } from './config'
import { nextFloat } from './rng'
import { dist2 } from './vec'
import { normalizeAngle } from './steering'

export function findClearSpot(s: GameState, rng: RngState, clearance: number, excludeId?: SnakeId) {
  const points = [s.player, ...s.opponents].filter(snake => snake.id !== excludeId).flatMap(snake => snake.points)
  let pos = { x: SPAWN_MARGIN, y: SPAWN_MARGIN }
  let best = -Infinity
  // Clearance is a threshold on the result, never an early-exit condition.
  void clearance
  for (let i = 0; i < SPAWN_CANDIDATES; i++) {
    const x = nextFloat(rng)
    const y = nextFloat(x.rng)
    rng = y.rng
    const candidate = {
      x: SPAWN_MARGIN + x.value * (s.arena.width - 2 * SPAWN_MARGIN),
      y: SPAWN_MARGIN + y.value * (s.arena.height - 2 * SPAWN_MARGIN),
    }
    let score = Infinity
    for (const point of points) score = Math.min(score, dist2(point, candidate))
    if (score > best) { best = score; pos = candidate }
  }
  return { pos, heading: normalizeAngle(Math.atan2(s.arena.height / 2 - pos.y, s.arena.width / 2 - pos.x)), rng }
}
