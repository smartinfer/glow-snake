import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T04: steering: directionAngle maps screen directions with Up = top
// T05: steering: turnToward clamps to maxTurn along the shortest arc
// T06: steering: normalizeAngle maps into (−π, π]
// T07: steering: opposite target turns positive; non-finite inputs keep heading
// T08: steering: a 90° keyboard request is never instant
// T09: steering: holding Up moves the head toward the top every step
// T10: steering: pointer target pulls the heading toward it
// T11: steering: pointer within the 12-unit deadzone holds the heading
// T12: steering: non-finite intents behave exactly like none

function isolated(): GameState {
  const s = g.start(g.createGame(1))
  s.opponents = s.opponents.map((o, i) => g.layoutSnake(o.id, { x: 200 + 400 * i, y: 100 }, 0, g.START_LENGTH)) as GameState['opponents']
  s.food = Array.from({ length: g.FOOD_COUNT }, () => ({ x: 1400, y: 100 }))
  return s
}

test('steering: directionAngle maps screen directions with Up = top', () => {
  expect(['up', 'down', 'left', 'right'].map(d => g.directionAngle(d as g.Direction))).toEqual([-Math.PI / 2, Math.PI / 2, Math.PI, 0])
})
test('steering: turnToward clamps to maxTurn along the shortest arc', () => {
  expect(g.turnToward(0, Math.PI / 2, .1)).toBe(.1)
  expect(g.turnToward(0, -Math.PI / 2, .1)).toBe(-.1)
  expect(g.turnToward(3, -3, .1)).toBeCloseTo(3.1, 12)
  expect(g.turnToward(0, .05, .1)).toBe(.05)
})
test('steering: normalizeAngle maps into (−π, π]', () => {
  for (const [a, b] of [[Math.PI, Math.PI], [-Math.PI, Math.PI], [3 * Math.PI, Math.PI], [2 * Math.PI, 0], [-Math.PI / 2, -Math.PI / 2]]) expect(g.normalizeAngle(a)).toBe(b)
})
test('steering: opposite target turns positive; non-finite inputs keep heading', () => {
  expect(g.turnToward(0, Math.PI, .1)).toBe(.1)
  expect(g.turnToward(1, NaN, .1)).toBe(1)
  expect(g.turnToward(1, 2, Infinity)).toBe(1)
  expect(g.turnToward(1, 2, -1)).toBe(1)
  for (const a of [NaN, Infinity, -Infinity]) expect(g.normalizeAngle(a)).toBe(0)
})
test('steering: a 90° keyboard request is never instant', () => {
  let s = isolated()
  for (let i = 1; i <= 54; i++) {
    const h = s.player.heading
    s = g.step(s, { kind: 'heading', angle: g.directionAngle('down') }, g.STEP_DT).state
    expect(Math.abs(g.normalizeAngle(s.player.heading - h))).toBeLessThanOrEqual(g.TURN_RATE * g.STEP_DT + 1e-9)
    if (i < 54) expect(Math.abs(s.player.heading - Math.PI / 2)).toBeGreaterThan(1e-6)
  }
  expect(s.player.heading).toBe(Math.PI / 2)
})
test('steering: holding Up moves the head toward the top every step', () => {
  let s = isolated()
  for (let i = 0; i < 120; i++) {
    const y = s.player.points[0].y
    s = g.step(s, { kind: 'heading', angle: g.directionAngle('up') }, g.STEP_DT).state
    expect(s.player.points[0].y).toBeLessThan(y)
  }
  expect(s.player.heading).toBe(-Math.PI / 2)
})
test('steering: pointer target pulls the heading toward it', () => {
  for (const [target, count] of [[{ x: 800, y: 800 }, 120], [{ x: 800, y: 520 }, 30]] as const) {
    let s = isolated()
    let gap = Infinity
    for (let i = 0; i < count; i++) {
      const p = s.player.points[0], h = s.player.heading
      const b = Math.atan2(target.y - p.y, target.x - p.x)
      gap = Math.abs(g.normalizeAngle(b - h))
      s = g.step(s, { kind: 'pointer', target }, g.STEP_DT).state
      expect(Math.abs(g.normalizeAngle(b - s.player.heading))).toBeCloseTo(Math.max(0, gap - g.TURN_RATE * g.STEP_DT), 9)
    }
    if (count === 120) expect(gap).toBeLessThanOrEqual(1e-9)
  }
})
test('steering: pointer within the 12-unit deadzone holds the heading', () => {
  for (const y of [11.9, g.POINTER_DEADZONE]) expect(g.intentHeading({ x: 0, y: 0 }, 0, { kind: 'pointer', target: { x: 0, y } })).toBe(0)
  expect(g.intentHeading({ x: 0, y: 0 }, 0, { kind: 'pointer', target: { x: 0, y: 12.1 } })).toBe(Math.PI / 2)
})
test('steering: non-finite intents behave exactly like none', () => {
  const s = isolated(), control = g.step(s, { kind: 'none' }, g.STEP_DT)
  const intents = [{ kind: 'pointer', target: { x: NaN, y: 0 } }, { kind: 'heading', angle: Infinity }, { kind: 'unknown' }] as PlayerIntent[]
  for (const intent of intents) expect(g.step(s, intent, g.STEP_DT)).toEqual(control)
})
