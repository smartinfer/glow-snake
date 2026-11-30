import type { Snake, SnakeId, Vec } from './types'
import { SEGMENT_SPACING } from './config'
import { normalizeAngle } from './steering'
import { add, fromAngle, len, scale, sub } from './vec'

export function layoutSnake(id: SnakeId, head: Vec, heading: number, length: number): Snake {
  return {
    id, heading: normalizeAngle(heading), targetLength: length,
    points: Array.from({ length }, (_, i) => add(head, scale(fromAngle(heading), -i * SEGMENT_SPACING))),
  }
}

export function advanceSnake(snake: Snake, heading: number, distance: number): Snake {
  const points = [add(snake.points[0], scale(fromAngle(heading), distance))]
  for (let i = 1; i < snake.points.length; i++) {
    const delta = sub(snake.points[i], points[i - 1])
    const gap = len(delta)
    points.push(gap > SEGMENT_SPACING
      ? add(points[i - 1], scale(delta, SEGMENT_SPACING / gap))
      : { ...snake.points[i] })
  }
  return { ...snake, heading: normalizeAngle(heading), points }
}

export function growSnake(snake: Snake, by: number, cap: number): Snake {
  const targetLength = Math.min(cap, snake.points.length + by)
  const points = snake.points.map(p => ({ ...p }))
  while (points.length < targetLength) points.push({ ...snake.points[snake.points.length - 1] })
  return { ...snake, targetLength, points }
}
