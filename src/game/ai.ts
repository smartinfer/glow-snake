import type { GameState, SnakeId } from './types'
import { FEELER_ANGLE, FEELER_LENGTH, SNAKE_RADIUS } from './config'
import { headHitsSnake, hitsBoundary } from './collision'
import { isProtected } from './rules'
import { normalizeAngle } from './steering'
import { add, dist2, fromAngle, scale } from './vec'

export function opponentHeading(s: GameState, id: SnakeId): number {
  const snake = s.opponents.find(o => o.id === id)!
  const head = snake.points[0]
  const theta = snake.heading
  const others = [...s.opponents.filter(o => o.id !== id), ...(isProtected(s) ? [] : [s.player])]
  const blocked = (angle: number) => {
    const feeler = add(head, scale(fromAngle(angle), FEELER_LENGTH))
    return hitsBoundary(feeler, SNAKE_RADIUS, s.arena) || others.some(o => headHitsSnake(feeler, SNAKE_RADIUS, o))
  }
  const c = blocked(theta), a = blocked(theta - FEELER_ANGLE), b = blocked(theta + FEELER_ANGLE)
  if (!c && !a && !b) {
    let nearest = Infinity
    let heading = theta
    for (const food of s.food) {
      const distance = dist2(head, food)
      if (distance < nearest) {
        nearest = distance
        heading = Math.atan2(food.y - head.y, food.x - head.x)
      }
    }
    return normalizeAngle(heading)
  }
  return normalizeAngle(theta + (!a && b ? -Math.PI / 2 : !b ? Math.PI / 2 : Math.PI))
}
