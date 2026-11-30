import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T28: ai: a clear opponent heads for the nearest food
// T29: ai: an opponent turns away from a wall ahead
// T30: ai: an opponent turns away from another body ahead and ignores a shielded player

function fixture(): GameState {
  const s = g.start(g.createGame(1))
  s.player = g.layoutSnake('player', { x: 800, y: 800 }, 0, g.START_LENGTH)
  s.opponents = s.opponents.map((o, i) => g.layoutSnake(o.id, { x: 400 + i * 400, y: 400 }, 0, g.START_LENGTH)) as GameState['opponents']
  s.food = Array.from({ length: g.FOOD_COUNT }, () => ({ x: 400, y: 600 }))
  return s
}
test('ai: a clear opponent heads for the nearest food', () => {
  const s = fixture()
  expect(g.opponentHeading(s, 'opp-1')).toBeCloseTo(Math.PI / 2, 12)
  s.food[1] = { x: 400, y: 300 }
  expect(g.opponentHeading(s, 'opp-1')).toBeCloseTo(-Math.PI / 2, 12)
  s.food[0] = { x: 500, y: 400 }
  expect(g.opponentHeading(s, 'opp-1')).toBe(0)
  s.food = []
  expect(g.opponentHeading(s, 'opp-1')).toBe(0)
})
test('ai: an opponent turns away from a wall ahead', () => {
  const s = fixture()
  for (const [gap, angle] of [[60, Math.PI], [92, Math.PI / 2]]) {
    s.opponents[0] = g.layoutSnake('opp-1', { x: s.arena.width - gap, y: 400 }, 0, g.START_LENGTH)
    expect(g.opponentHeading(s, 'opp-1')).toBeCloseTo(angle, 12)
  }
})
test('ai: an opponent turns away from another body ahead and ignores a shielded player', () => {
  const s = fixture()
  const points = [{ x: 400 + g.FEELER_LENGTH, y: 400 }, { x: 400 + g.FEELER_LENGTH * Math.cos(g.FEELER_ANGLE), y: 400 + g.FEELER_LENGTH * Math.sin(g.FEELER_ANGLE) }]
  const old = s.opponents[1]
  s.opponents[1] = { ...old, points, targetLength: points.length }
  expect(g.opponentHeading(s, 'opp-1')).toBeCloseTo(-Math.PI / 2, 12)
  s.opponents[1] = old
  s.player = { ...s.player, points, targetLength: points.length }
  s.protectedFor = 1
  expect(g.opponentHeading(s, 'opp-1')).toBeCloseTo(Math.PI / 2, 12)
})
