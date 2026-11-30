import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T36: world: createGame builds the documented initial state
// T37: world: eating a pellet adds 10 points, 3 points of length, and keeps 20 pellets
// T38: world: the third pellet awards an extra life
// T39: world: hitting an opponent costs exactly one life and keeps the score
// T40: world: hitting the boundary costs exactly one life and keeps the score
// T41: world: respawn is short, protected, clear and keeps the score
// T42: world: a collision 1.99 s after respawn is ignored; at 2.01 s it costs a life
// T43: world: a shielded player is no hazard, is not hurt, and stays inside the fence
// T44: world: a crashed opponent is replaced in the same step
// T45: world: three opponents exist after every step of long runs
// T46: world: the last life ends the game once and freezes it
// T47: world: events are ordered by resolution phase
// T48: world: identical seeds and inputs give identical runs
// T49: world: step never mutates its input
// T50: world: invalid dt is a no-op
// T51: world: lives always equal 3 + milestones − lives lost
// T52: world: journey-1 rule path (sequence + smoke)
// T57: world: smoke — 10,000 steps of hostile input never throw and keep invariants
// T58: world: a milestone earned in the same step saves a last-life collision

const none: PlayerIntent = { kind: 'none' }
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y)
function safe(s = g.start(g.createGame(1))): GameState {
  return { ...s, player: g.layoutSnake('player', { x: 800, y: 500 }, 0, g.START_LENGTH),
    opponents: s.opponents.map((o, i) => g.layoutSnake(o.id, { x: 300 + 500 * i, y: 200 }, 0, g.START_LENGTH)) as GameState['opponents'],
    food: Array.from({ length: g.FOOD_COUNT }, () => ({ x: 1400, y: 900 })) }
}
function contact(s = safe()): GameState {
  const r = safe(s)
  r.opponents[0] = g.layoutSnake('opp-1', { x: 900, y: 500 }, 0, g.START_LENGTH)
  return r
}
function tick(s: GameState) { return g.step(s, none, g.STEP_DT) }
function expire(s: GameState, count = 240): GameState {
  for (let i = 0; i < count; i++) s = tick(safe(s)).state
  return s
}
function scripted(i: number): PlayerIntent {
  return i % 3 === 0 ? { kind: 'pointer', target: { x: 800 + 500 * Math.cos(i / 100), y: 500 + 300 * Math.sin(i / 100) } }
    : i % 3 === 1 ? { kind: 'heading', angle: i / 90 } : none
}
function clearance(s: GameState, events: g.GameEvent[]) {
  const head = s.player.points[0]
  expect(head.x).toBeGreaterThanOrEqual(g.SPAWN_MARGIN); expect(head.x).toBeLessThanOrEqual(s.arena.width - g.SPAWN_MARGIN)
  expect(head.y).toBeGreaterThanOrEqual(g.SPAWN_MARGIN); expect(head.y).toBeLessThanOrEqual(s.arena.height - g.SPAWN_MARGIN)
  for (const o of s.opponents) {
    if (events.some(e => e.type === 'OpponentRespawned' && e.id === o.id)) continue
    for (const p of s.player.points) for (const q of o.points) expect(distance(p, q)).toBeGreaterThanOrEqual(2 * g.SNAKE_RADIUS)
  }
}
test('world: createGame builds the documented initial state', () => {
  const s = g.createGame(1)
  expect(s).toMatchObject({ phase: 'ready', score: 0, lives: g.START_LIVES, milestonesAwarded: 0, protectedFor: 0 })
  expect(s.player).toEqual(g.layoutSnake('player', { x: 800, y: 500 }, 0, g.START_LENGTH))
  expect(s.opponents.map(o => o.id)).toEqual(['opp-1', 'opp-2', 'opp-3'])
  expect(s.food).toHaveLength(g.FOOD_COUNT)
  for (let seed = 1; seed <= 200; seed++) {
    const state = g.createGame(seed)
    const snakes = [state.player, ...state.opponents]
    for (let i = 1; i < snakes.length; i++) {
      expect(snakes[i].points).toHaveLength(g.START_LENGTH)
      for (let j = 0; j < i; j++) for (const p of snakes[i].points) for (const q of snakes[j].points) expect(distance(p, q)).toBeGreaterThanOrEqual(2 * g.SNAKE_RADIUS)
    }
    // Reconstruct the frozen initial placement protocol to assert availability too.
    const partial = { ...state, opponents: [] as unknown as GameState['opponents'] }
    let rng = g.seedRng(seed)
    for (const opponent of state.opponents) {
      const spot = g.findClearSpot(partial, rng, g.RESPAWN_CLEARANCE)
      for (const other of [partial.player, ...partial.opponents]) for (const p of other.points) expect(distance(spot.pos, p)).toBeGreaterThanOrEqual(g.RESPAWN_CLEARANCE)
      expect(opponent.points[0]).toEqual(spot.pos)
      rng = spot.rng; partial.opponents.push(opponent)
    }
  }
  expect(g.createGame(1, { width: 100, height: NaN }).arena).toEqual(g.DEFAULT_ARENA)
})
test('world: eating a pellet adds 10 points, 3 points of length, and keeps 20 pellets', () => {
  const s = safe(), pos = { x: 801, y: 500 }; s.food[0] = pos
  const r = tick(s)
  expect(r.state.score).toBe(g.POINTS_PER_PELLET)
  expect(r.state.player.points).toHaveLength(g.START_LENGTH + g.GROWTH_PER_PELLET)
  expect(r.events).toEqual([{ type: 'FoodEaten', snakeId: 'player', pos }])
  expect(r.state.food).toHaveLength(g.FOOD_COUNT); expect(r.state.food).not.toContainEqual(pos)
})
test('world: the third pellet awards an extra life', () => {
  const s = safe(); s.score = 20; s.food[0] = { x: 801, y: 500 }
  const r = tick(s)
  expect(r.state).toMatchObject({ score: 30, lives: 4, milestonesAwarded: 1 })
  expect(r.events).toEqual([{ type: 'FoodEaten', snakeId: 'player', pos: s.food[0] }, { type: 'ExtraLife', lives: 4 }])
})
test('world: hitting an opponent costs exactly one life and keeps the score', () => {
  const s = contact(); s.score = 30; s.lives = 4; s.milestonesAwarded = 1
  const r = tick(s)
  expect(r.state).toMatchObject({ lives: 3, score: 30 })
  expect(r.events.filter(e => e.type === 'LifeLost')).toHaveLength(1)
})
test('world: hitting the boundary costs exactly one life and keeps the score', () => {
  const s = safe(); s.player = g.layoutSnake('player', { x: 9, y: 500 }, Math.PI, g.START_LENGTH)
  const r = tick(s)
  expect(r.state.lives).toBe(s.lives - 1); expect(r.state.score).toBe(s.score)
  expect(r.events.filter(e => e.type === 'LifeLost')).toHaveLength(1)
})
test('world: respawn is short, protected, clear and keeps the score', () => {
  const s = contact(); s.score = 30; s.lives = 4; s.milestonesAwarded = 1
  s.player = g.growSnake(s.player, 9, Infinity)
  const r = tick(s)
  expect(r.state.player.points).toHaveLength(g.START_LENGTH)
  expect(r.state.player.targetLength).toBe(g.START_LENGTH)
  expect(r.state.protectedFor).toBe(g.PROTECTION_SECONDS); expect(r.state.score).toBe(30)
  expect(r.events).toContainEqual({ type: 'PlayerRespawned', pos: r.state.player.points[0] })
  clearance(r.state, r.events)
})
test('world: a collision 1.99 s after respawn is ignored; at 2.01 s it costs a life', () => {
  const respawn = tick(contact()).state
  expect(respawn.protectedFor).toBe(g.PROTECTION_SECONDS)
  const early = tick(contact(expire(respawn, 238)))
  expect(early.events.filter(e => e.type === 'LifeLost')).toHaveLength(0)
  expect(early.state.lives).toBe(respawn.lives)
  const late = tick(contact(expire(respawn, 241)))
  expect(late.events.filter(e => e.type === 'LifeLost')).toHaveLength(1)
  expect(late.state.lives).toBe(respawn.lives - 1)
})
test('world: a shielded player is no hazard, is not hurt, and stays inside the fence', () => {
  const s = contact(); s.protectedFor = 1
  s.opponents[0] = g.layoutSnake('opp-1', s.player.points[0], 0, g.START_LENGTH)
  const r = tick(s)
  expect(r.events.filter(e => e.type === 'LifeLost' || e.type === 'OpponentRespawned')).toEqual([])
  let wall = safe(); wall.protectedFor = g.PROTECTION_SECONDS
  wall.player = g.layoutSnake('player', { x: 9, y: 500 }, Math.PI, g.START_LENGTH)
  for (let i = 0; i < 200; i++) {
    wall = tick(wall).state
    expect(wall.player.points[0].x).toBeGreaterThanOrEqual(g.SNAKE_RADIUS)
    expect(wall.lives).toBe(g.START_LIVES)
    for (let j = 1; j < wall.player.points.length; j++) expect(distance(wall.player.points[j], wall.player.points[j - 1])).toBeLessThanOrEqual(g.SEGMENT_SPACING + 1e-9)
  }
})
test('world: a crashed opponent is replaced in the same step', () => {
  for (const mode of ['wall', 'opponent', 'player']) {
    const s = safe()
    const head = mode === 'wall' ? { x: s.arena.width - g.SNAKE_RADIUS - 1, y: 400 }
      : mode === 'opponent' ? { ...s.opponents[1].points[8] } : { ...s.player.points[8] }
    s.opponents[0] = g.layoutSnake('opp-1', head, 0, g.START_LENGTH)
    const h = g.turnToward(0, g.opponentHeading(s, 'opp-1'), g.TURN_RATE * g.STEP_DT)
    const from = { x: head.x + Math.cos(h) * g.OPPONENT_SPEED * g.STEP_DT, y: head.y + Math.sin(h) * g.OPPONENT_SPEED * g.STEP_DT }
    const r = tick(s)
    expect(r.state.opponents).toHaveLength(g.OPPONENT_COUNT)
    expect(r.state.opponents[0].points).toHaveLength(g.START_LENGTH)
    expect(r.events.filter(e => e.type === 'OpponentRespawned' && e.id === 'opp-1')).toEqual([{ type: 'OpponentRespawned', id: 'opp-1', from, to: r.state.opponents[0].points[0] }])
    expect(r.state.opponents[0].points[0]).not.toEqual(from)
  }
})
test('world: three opponents exist after every step of long runs', () => {
  for (let seed = 1; seed <= 20; seed++) {
    let s = g.start(g.createGame(seed))
    for (let i = 0; i < 3000; i++) {
      s = g.step(s, scripted(i), g.STEP_DT).state
      expect(s.opponents.map(o => o.id)).toEqual(['opp-1', 'opp-2', 'opp-3'])
      for (const o of s.opponents) { expect(o.points.length).toBeGreaterThanOrEqual(g.START_LENGTH); expect(o.points.length).toBeLessThanOrEqual(g.OPPONENT_MAX_LENGTH) }
      if (s.phase === 'gameOver') s = g.restart(s)
    }
  }
}, 30000)
test('world: the last life ends the game once and freezes it', () => {
  const s = contact(); s.lives = 1
  const r = tick(s)
  expect(r.state).toMatchObject({ lives: 0, phase: 'gameOver' })
  expect(r.events.map(e => e.type)).toEqual(['LifeLost', 'GameOver'])
  expect(r.events.at(-1)).toEqual({ type: 'GameOver', score: 0 })
  expect(tick(r.state).state).toBe(r.state); expect(tick(r.state).events).toEqual([])
})
test('world: events are ordered by resolution phase', () => {
  const s = contact(); s.score = 20
  s.opponents[1] = g.layoutSnake('opp-2', { x: 400, y: 200 }, 0, g.START_LENGTH)
  s.opponents[2] = g.layoutSnake('opp-3', { x: 1591, y: 200 }, 0, g.START_LENGTH)
  s.food[0] = { x: 801, y: 500 }; s.food[1] = { x: 401, y: 200 }
  const r = tick(s)
  expect(r.events.map(e => e.type)).toEqual(['FoodEaten', 'ExtraLife', 'FoodEaten', 'LifeLost', 'PlayerRespawned', 'OpponentRespawned'])
  expect(r.events[0]).toEqual({ type: 'FoodEaten', snakeId: 'player', pos: s.food[0] })
  expect(r.events[1]).toEqual({ type: 'ExtraLife', lives: 4 })
  expect(r.events[2]).toEqual({ type: 'FoodEaten', snakeId: 'opp-2', pos: s.food[1] })
  expect(r.events[5]).toMatchObject({ id: 'opp-3' })
  expect(r.state).toMatchObject({ score: 30, lives: 3, milestonesAwarded: 1, phase: 'playing', protectedFor: g.PROTECTION_SECONDS })
  expect(r.state.player.points).toHaveLength(g.START_LENGTH); expect(r.state.player.targetLength).toBe(g.START_LENGTH)
})
test('world: identical seeds and inputs give identical runs', () => {
  let a = g.start(g.createGame(7)), b = g.start(g.createGame(7))
  for (let i = 0; i < 2400; i++) {
    const ra = g.step(a, scripted(i), g.STEP_DT), rb = g.step(b, scripted(i), g.STEP_DT)
    expect(ra).toEqual(rb)
    a = ra.state; b = rb.state
    if (a.phase === 'gameOver') { a = g.restart(a); b = g.restart(b) }
  }
})
test('world: step never mutates its input', () => {
  function freeze<T>(value: T): T {
    if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value) }
    return value
  }
  for (let i = 0; i < 50; i++) {
    const s = contact(g.start(g.createGame(i))); s.food[0] = { x: 801, y: 500 }; s.score = 20
    const snapshot = structuredClone(s); freeze(s)
    const r = tick(s)
    expect(r.events.map(e => e.type)).toEqual(['FoodEaten', 'ExtraLife', 'LifeLost', 'PlayerRespawned'])
    expect(s).toEqual(snapshot)
    expect(g.restart(freeze({ ...s, phase: 'gameOver', lives: 0 })).phase).toBe('playing')
    expect(g.start(freeze({ ...s, phase: 'ready' })).phase).toBe('playing')
  }
})
test('world: invalid dt is a no-op', () => {
  const s = safe()
  for (const dt of [0, -g.STEP_DT, NaN, Infinity, -Infinity, g.MAX_STEP_DT + 1e-9, 1e308, Number.MAX_VALUE]) {
    const r = g.step(s, none, dt); expect(r.state).toBe(s); expect(r.events).toEqual([])
  }
  const r = g.step(s, none, g.MAX_STEP_DT)
  expect(r.state).not.toBe(s)
  expect(distance(r.state.player.points[0], s.player.points[0])).toBeCloseTo(g.PLAYER_SPEED * g.MAX_STEP_DT, 9)
  for (const o of [r.state.player, ...r.state.opponents]) for (const p of o.points) { expect(Number.isFinite(p.x)).toBe(true); expect(Number.isFinite(p.y)).toBe(true) }
})
test('world: lives always equal 3 + milestones − lives lost', () => {
  for (let seed = 1; seed <= 10; seed++) {
    let s = g.start(g.createGame(seed)), lost = 0
    for (let i = 0; i < 5000; i++) {
      if (i % 317 === 316 && !g.isProtected(s)) s = contact(s)
      if (i % 40 === 0) s = { ...s, food: s.food.map((p, j) => j === 0
        ? { x: s.player.points[0].x + Math.cos(s.player.heading), y: s.player.points[0].y + Math.sin(s.player.heading) } : p) }
      const r = g.step(s, scripted(i), g.STEP_DT)
      lost += r.events.filter(e => e.type === 'LifeLost').length
      s = r.state
      expect(s.milestonesAwarded).toBe(Math.floor(s.score / g.MILESTONE_POINTS))
      expect(s.lives).toBe(g.START_LIVES + s.milestonesAwarded - lost)
      if (s.phase === 'gameOver') { s = g.restart(s); lost = 0 }
    }
  }
}, 30000)

test('world: journey-1 rule path (sequence + smoke)', () => {
  let s = g.start(g.createGame(2026))
  for (let i = 0; i < 3; i++) {
    s = safe(s); s.food[0] = { x: 801, y: 500 }
    const r = tick(s)
    expect(r.events.filter(e => e.type === 'FoodEaten' && e.snakeId === 'player')).toHaveLength(1)
    s = r.state
  }
  expect(s).toMatchObject({ score: 30, lives: 4, milestonesAwarded: 1 })
  let r = tick(contact(s)); s = r.state
  expect(s).toMatchObject({ score: 30, lives: 3, protectedFor: g.PROTECTION_SECONDS })
  expect(s.player.points).toHaveLength(g.START_LENGTH)
  for (let k = 1; k <= 240; k++) {
    r = tick(k <= 200 && k % 10 === 0 ? contact(s) : safe(s)); s = r.state
    expect(r.events.filter(e => e.type === 'LifeLost')).toEqual([])
  }
  expect(s.protectedFor).toBe(0)
  for (let life = 2; life >= 0; life--) {
    r = tick(contact(s)); s = r.state
    expect(r.events.filter(e => e.type === 'LifeLost')).toHaveLength(1)
    expect(s.lives).toBe(life); expect(s.score).toBe(30)
    if (life > 0) s = expire(s)
  }
  expect(s.phase).toBe('gameOver')
  expect(r.events).toContainEqual({ type: 'GameOver', score: 30 })
  s = g.restart(s)
  expect(s).toMatchObject({ phase: 'playing', score: 0, lives: g.START_LIVES, milestonesAwarded: 0 })
})
test('world: smoke — 10,000 steps of hostile input never throw and keep invariants', () => {
  let s = g.start(g.createGame(2026))
  const intents: PlayerIntent[] = [none, { kind: 'pointer', target: { x: NaN, y: Infinity } }, { kind: 'heading', angle: -Infinity }, { kind: 'pointer', target: { x: 1e308, y: -1e308 } }, { kind: 'heading', angle: 1e308 }, { kind: 'pointer', target: { x: 200, y: 700 } }]
  for (let i = 0; i < 10000; i++) {
    s = g.step(s, intents[i % intents.length], g.STEP_DT).state
    expect(s.food).toHaveLength(g.FOOD_COUNT); expect(s.opponents).toHaveLength(g.OPPONENT_COUNT)
    expect(s.score % g.POINTS_PER_PELLET).toBe(0); expect(s.lives).toBeGreaterThanOrEqual(0)
    expect(s.protectedFor).toBeGreaterThanOrEqual(0); expect(s.protectedFor).toBeLessThanOrEqual(g.PROTECTION_SECONDS)
    for (const o of [s.player, ...s.opponents]) for (const p of o.points) { expect(Number.isFinite(p.x)).toBe(true); expect(Number.isFinite(p.y)).toBe(true) }
    if (s.phase === 'gameOver') s = g.restart(s)
  }
}, 30000)
test('world: a milestone earned in the same step saves a last-life collision', () => {
  const s = contact(); s.lives = 1; s.score = 20; s.food[0] = { x: 801, y: 500 }
  const r = tick(s), events = r.events.filter(e => e.type !== 'OpponentRespawned')
  expect(events.map(e => e.type)).toEqual(['FoodEaten', 'ExtraLife', 'LifeLost', 'PlayerRespawned'])
  expect(events[0]).toEqual({ type: 'FoodEaten', snakeId: 'player', pos: s.food[0] })
  expect(events[1]).toEqual({ type: 'ExtraLife', lives: 2 })
  expect(r.state).toMatchObject({ phase: 'playing', lives: 1, score: 30, milestonesAwarded: 1, protectedFor: g.PROTECTION_SECONDS })
  expect(r.state.player.points).toHaveLength(g.START_LENGTH)
  s.food[0] = { x: 1400, y: 900 }
  const control = tick(s)
  expect(control.state).toMatchObject({ lives: 0, phase: 'gameOver' })
  expect(control.events.filter(e => e.type !== 'OpponentRespawned').map(e => e.type)).toEqual(['LifeLost', 'GameOver'])
  expect(control.events).toContainEqual({ type: 'GameOver', score: 20 })
})
