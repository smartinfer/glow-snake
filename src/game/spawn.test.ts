import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T23: spawn: findClearSpot is deterministic and consumes exactly 64 draws
// T24: spawn: spots lie inside the 120-unit margin and face the centre
// T25: spawn: picks the farthest candidate and honours excludeId
// T26: spawn: respawned player body is clear of every opponent (200 seeds)
// T27: spawn: a crowded arena still returns a deterministic in-margin spot

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y)
function margin(p: Vec) {
  expect(p.x).toBeGreaterThanOrEqual(g.SPAWN_MARGIN)
  expect(p.x).toBeLessThanOrEqual(g.DEFAULT_ARENA.width - g.SPAWN_MARGIN)
  expect(p.y).toBeGreaterThanOrEqual(g.SPAWN_MARGIN)
  expect(p.y).toBeLessThanOrEqual(g.DEFAULT_ARENA.height - g.SPAWN_MARGIN)
}
test('spawn: findClearSpot is deterministic and consumes exactly 64 draws', () => {
  const s = g.createGame(1), r = g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE)
  expect(r).toEqual(g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE))
  let rng = s.rng
  for (let i = 0; i < g.SPAWN_CANDIDATES * 2; i++) rng = g.nextFloat(rng).rng
  expect(r.rng).toEqual(rng)
})
test('spawn: spots lie inside the 120-unit margin and face the centre', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = g.createGame(seed), r = g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE)
    margin(r.pos)
    expect(r.heading).toBeCloseTo(Math.atan2(s.arena.height / 2 - r.pos.y, s.arena.width / 2 - r.pos.x), 12)
  }
})
test('spawn: picks the farthest candidate and honours excludeId', () => {
  const s = g.createGame(17)
  for (const excluded of [undefined, 'player'] as const) {
    let rng = s.rng
    const points = [s.player, ...s.opponents].filter(o => o.id !== excluded).flatMap(o => o.points)
    const candidates = Array.from({ length: g.SPAWN_CANDIDATES }, () => {
      const x = g.nextFloat(rng), y = g.nextFloat(x.rng); rng = y.rng
      const p = { x: g.SPAWN_MARGIN + x.value * (s.arena.width - 2 * g.SPAWN_MARGIN), y: g.SPAWN_MARGIN + y.value * (s.arena.height - 2 * g.SPAWN_MARGIN) }
      return { p, score: Math.min(...points.map(q => distance(p, q))) }
    })
    const winner = candidates.reduce((a, b) => b.score > a.score ? b : a)
    expect(g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE, excluded).pos).toEqual(winner.p)
  }
  const before = g.findClearSpot(s, s.rng, 0, 'player')
  s.player = g.layoutSnake('player', { x: 1400, y: 700 }, 1, 100)
  expect(g.findClearSpot(s, s.rng, 0, 'player')).toEqual(before)
})
test('spawn: respawned player body is clear of every opponent (200 seeds)', () => {
  for (let seed = 1; seed <= 200; seed++) {
    let s = g.start(g.createGame(seed))
    for (let i = 0; i < 300; i++) {
      s = g.step(s, { kind: 'none' }, g.STEP_DT).state
      if (s.phase === 'gameOver') s = g.restart(s)
    }
    const spot = g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE, 'player')
    const snake = g.layoutSnake('player', spot.pos, spot.heading, g.START_LENGTH)
    for (const o of s.opponents) for (const q of o.points) {
      expect(distance(spot.pos, q)).toBeGreaterThanOrEqual(g.RESPAWN_CLEARANCE)
      for (const p of snake.points) expect(distance(p, q)).toBeGreaterThanOrEqual(2 * g.SNAKE_RADIUS)
    }
    s = { ...s, lives: 3, protectedFor: 0, player: g.layoutSnake('player', { x: 9, y: 500 }, Math.PI, g.START_LENGTH) }
    const r = g.step(s, { kind: 'none' }, g.STEP_DT)
    expect(r.events.filter(e => e.type === 'LifeLost')).toHaveLength(1)
    expect(r.events.filter(e => e.type === 'PlayerRespawned')).toHaveLength(1)
    expect(r.state.lives).toBe(2)
    expect(r.state.player.points.length).toBe(g.START_LENGTH)
    expect(r.state.protectedFor).toBe(g.PROTECTION_SECONDS)
    margin(r.state.player.points[0])
    for (const o of r.state.opponents) {
      if (r.events.some(e => e.type === 'OpponentRespawned' && e.id === o.id)) continue
      for (const p of r.state.player.points) for (const q of o.points) expect(distance(p, q)).toBeGreaterThanOrEqual(2 * g.SNAKE_RADIUS)
    }
  }
}, 30000)
test('spawn: a crowded arena still returns a deterministic in-margin spot', () => {
  const s = g.createGame(1)
  const points: Vec[] = []
  for (let x = 0; x <= s.arena.width; x += 20) for (let y = 0; y <= s.arena.height; y += 20) points.push({ x, y })
  s.opponents[0] = { ...s.opponents[0], points, targetLength: points.length }
  const r = g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE)
  expect(r).toEqual(g.findClearSpot(s, s.rng, g.RESPAWN_CLEARANCE))
  expect(Math.min(...points.map(p => distance(p, r.pos)))).toBeLessThan(g.RESPAWN_CLEARANCE)
  margin(r.pos)
})
