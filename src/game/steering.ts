import type { Direction, PlayerIntent, Vec } from './types'
import { POINTER_DEADZONE } from './config'

export function normalizeAngle(a: number): number {
  if (!Number.isFinite(a)) return 0
  const wrapped = a % (2 * Math.PI)
  if (wrapped > Math.PI) return wrapped - 2 * Math.PI
  if (wrapped <= -Math.PI) return wrapped + 2 * Math.PI
  return wrapped === 0 ? 0 : wrapped
}

export function turnToward(heading: number, target: number, maxTurn: number): number {
  if (!Number.isFinite(target) || !Number.isFinite(maxTurn)) return normalizeAngle(heading)
  const d = normalizeAngle(target - heading)
  const m = Math.max(0, maxTurn)
  return normalizeAngle(heading + Math.max(-m, Math.min(m, d)))
}

export function directionAngle(dir: Direction): number {
  return { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[dir]
}

export function intentHeading(head: Vec, heading: number, intent: PlayerIntent): number {
  if (intent.kind === 'heading' && Number.isFinite(intent.angle)) return intent.angle
  if (intent.kind === 'pointer' && Number.isFinite(intent.target.x) && Number.isFinite(intent.target.y)) {
    const x = intent.target.x - head.x
    const y = intent.target.y - head.y
    if (Math.hypot(x, y) > POINTER_DEADZONE) return Math.atan2(y, x)
  }
  return heading
}
