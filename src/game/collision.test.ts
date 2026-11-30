import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T19: collision: head-vs-segment uses the strict radius sum
// T20: collision: the other snake's head counts as a segment
// T21: collision: boundary is strict on all four walls
// T22: collision: crossing your own body costs nothing

test('collision: head-vs-segment uses the strict radius sum', () => {
  for (const [x, hit] of [[15.99, true], [16, false], [16.01, false]] as const) {
    expect(g.headHitsSnake({ x: 0, y: 0 }, g.SNAKE_RADIUS, g.layoutSnake('opp-1', { x, y: 0 }, 0, 1))).toBe(hit)
  }
})
test("collision: the other snake's head counts as a segment", () => {
  expect(g.headHitsSnake({ x: 801, y: 500 }, g.SNAKE_RADIUS, g.layoutSnake('opp-1', { x: 800, y: 500 }, 0, 1))).toBe(true)
})
test('collision: boundary is strict on all four walls', () => {
  const { width, height } = g.DEFAULT_ARENA, r = g.SNAKE_RADIUS
  for (const p of [{ x: r, y: 500 }, { x: width - r, y: 500 }, { x: 800, y: r }, { x: 800, y: height - r }]) expect(g.hitsBoundary(p, r, g.DEFAULT_ARENA)).toBe(false)
  for (const p of [{ x: r - .01, y: 500 }, { x: width - r + .01, y: 500 }, { x: 800, y: r - .01 }, { x: 800, y: height - r + .01 }]) expect(g.hitsBoundary(p, r, g.DEFAULT_ARENA)).toBe(true)
})
test('collision: crossing your own body costs nothing', () => {
  const s = g.start(g.createGame(1))
  s.player.points[0] = { ...s.player.points[8] }
  s.food = Array.from({ length: g.FOOD_COUNT }, () => ({ x: 1400, y: 900 }))
  const r = g.step(s, { kind: 'none' }, g.STEP_DT)
  expect(r.state.lives).toBe(s.lives)
  expect(r.events.filter(e => e.type === 'LifeLost')).toEqual([])
})
