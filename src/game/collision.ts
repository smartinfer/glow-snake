import type { Arena, Snake, Vec } from './types'
import { SNAKE_RADIUS } from './config'
import { dist2 } from './vec'

export function headHitsSnake(head: Vec, headRadius: number, other: Snake): boolean {
  return other.points.some(p => dist2(head, p) < (headRadius + SNAKE_RADIUS) ** 2)
}

export function hitsBoundary(head: Vec, radius: number, arena: Arena): boolean {
  return head.x < radius || head.x > arena.width - radius || head.y < radius || head.y > arena.height - radius
}
