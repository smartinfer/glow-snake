import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T13: snake: layout puts 12 points behind the head at 10-unit spacing
// T14: snake: the head advances exactly speed·dt, not on a grid
// T15: snake: body spacing and turn limit hold over a curving run
// T16: snake: opponents advance exactly 170·dt
// T17: snake: growSnake appends the tail point and respects the cap
// T18: snake: an opponent never exceeds 40 points

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y)
test('snake: layout puts 12 points behind the head at 10-unit spacing', () => {
  const snake = g.layoutSnake('player', { x: 800, y: 500 }, 0, g.START_LENGTH)
  expect(snake.targetLength).toBe(g.START_LENGTH)
  expect(snake.points).toEqual(Array.from({ length: g.START_LENGTH }, (_, i) => ({ x: 800 - g.SEGMENT_SPACING * i, y: 500 })))
})
test('snake: the head advances exactly speed·dt, not on a grid', () => {
  const s = g.step(g.start(g.createGame(1)), { kind: 'none' }, g.STEP_DT).state
  expect(s.player.points[0].x).toBeCloseTo(800 + g.PLAYER_SPEED * g.STEP_DT, 9)
  expect(s.player.points[0].y).toBe(500)
})
test('snake: body spacing and turn limit hold over a curving run', () => {
  let s = g.start(g.createGame(1))
  for (let i = 0; i < 600; i++) {
    const before = s
    const result = g.step(s, { kind: 'pointer', target: { x: i % 120 < 60 ? 700 : 900, y: i % 200 < 100 ? 400 : 600 } }, g.STEP_DT)
    s = result.state
    for (const snake of [s.player, ...s.opponents]) {
      for (let j = 1; j < snake.points.length; j++) expect(distance(snake.points[j], snake.points[j - 1])).toBeLessThanOrEqual(g.SEGMENT_SPACING + 1e-9)
      const replaced = result.events.some(e => snake.id === 'player' ? e.type === 'PlayerRespawned' : e.type === 'OpponentRespawned' && e.id === snake.id)
      if (!replaced) {
        const old = [before.player, ...before.opponents].find(o => o.id === snake.id)!
        expect(Math.abs(g.normalizeAngle(snake.heading - old.heading))).toBeLessThanOrEqual(g.TURN_RATE * g.STEP_DT + 1e-9)
      }
    }
  }
})
test('snake: opponents advance exactly 170·dt', () => {
  const s = g.start(g.createGame(1))
  s.opponents = s.opponents.map((o, i) => g.layoutSnake(o.id, { x: 300 + 400 * i, y: 200 }, 0, g.START_LENGTH)) as GameState['opponents']
  const result = g.step(s, { kind: 'none' }, g.STEP_DT)
  expect(result.events.filter(e => e.type === 'OpponentRespawned')).toEqual([])
  result.state.opponents.forEach((o, i) => expect(distance(o.points[0], s.opponents[i].points[0])).toBeCloseTo(g.OPPONENT_SPEED * g.STEP_DT, 9))
})
test('snake: growSnake appends the tail point and respects the cap', () => {
  const s = g.layoutSnake('player', { x: 800, y: 500 }, 0, g.START_LENGTH)
  const grown = g.growSnake(s, g.GROWTH_PER_PELLET, Infinity)
  expect(grown.points.length).toBe(g.START_LENGTH + g.GROWTH_PER_PELLET)
  expect(grown.points.slice(-3)).toEqual(Array.from({ length: 3 }, () => s.points.at(-1)))
  for (const length of [39, 40]) expect(g.growSnake(g.layoutSnake('opp-1', { x: 800, y: 500 }, 0, length), g.GROWTH_PER_PELLET, g.OPPONENT_MAX_LENGTH).points.length).toBe(g.OPPONENT_MAX_LENGTH)
})
test('snake: an opponent never exceeds 40 points', () => {
  const s = g.start(g.createGame(1))
  s.opponents[0] = g.layoutSnake('opp-1', { x: 400, y: 200 }, 0, 39)
  s.food = Array.from({ length: g.FOOD_COUNT }, (_, i) => i < 2 ? { x: 401, y: 200 } : { x: 1400, y: 900 })
  const r = g.step(s, { kind: 'none' }, g.STEP_DT)
  expect(r.events.filter(e => e.type === 'FoodEaten' && e.snakeId === 'opp-1')).toHaveLength(2)
  expect(r.state.opponents[0].points.length).toBe(g.OPPONENT_MAX_LENGTH)
  expect(r.state.score).toBe(s.score)
})
