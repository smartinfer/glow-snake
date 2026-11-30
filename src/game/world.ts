import type { Arena, GameEvent, GameState, PlayerIntent, Snake, SnakeId, StepResult } from './types'
import {
  DEFAULT_ARENA, FOOD_COUNT, FOOD_RADIUS, GROWTH_PER_PELLET, MAX_STEP_DT,
  OPPONENT_MAX_LENGTH, OPPONENT_SPEED, PLAYER_SPEED, POINTS_PER_PELLET,
  PROTECTION_EPSILON, PROTECTION_SECONDS, RESPAWN_CLEARANCE, SNAKE_RADIUS,
  SPAWN_MARGIN, START_LENGTH, START_LIVES, TURN_RATE,
} from './config'
import { seedRng } from './rng'
import { advanceSnake, growSnake, layoutSnake } from './snake'
import { intentHeading, turnToward } from './steering'
import { findClearSpot } from './spawn'
import { opponentHeading } from './ai'
import { awardMilestones, isProtected } from './rules'
import { headHitsSnake, hitsBoundary } from './collision'
import { dist2 } from './vec'

export function createGame(seed: number, arena?: Arena): GameState {
  const bounds = arena && Number.isFinite(arena.width) && Number.isFinite(arena.height)
    && arena.width > 2 * SPAWN_MARGIN && arena.height > 2 * SPAWN_MARGIN ? arena : DEFAULT_ARENA
  // Construction alone uses a partial tuple so each placement sees only earlier snakes.
  const opponents: Snake[] = []
  const state: GameState = {
    phase: 'ready', arena: { ...bounds }, rng: seedRng(seed), score: 0,
    lives: START_LIVES, milestonesAwarded: 0, protectedFor: 0,
    player: layoutSnake('player', { x: bounds.width / 2, y: bounds.height / 2 }, 0, START_LENGTH),
    opponents: opponents as GameState['opponents'], food: [],
  }
  for (const id of ['opp-1', 'opp-2', 'opp-3'] as const) {
    const spot = findClearSpot(state, state.rng, RESPAWN_CLEARANCE)
    state.rng = spot.rng
    opponents.push(layoutSnake(id, spot.pos, spot.heading, START_LENGTH))
  }
  for (let i = 0; i < FOOD_COUNT; i++) {
    const spot = findClearSpot(state, state.rng, 0)
    state.rng = spot.rng
    state.food.push(spot.pos)
  }
  return state
}

export function start(s: GameState): GameState {
  return s.phase === 'ready' ? { ...s, phase: 'playing' } : s
}

export function restart(s: GameState): GameState {
  // The uint32 carried state is the initial state for the next placement sequence.
  return s.phase === 'gameOver' ? start(createGame(s.rng.s, s.arena)) : s
}

export function step(s: GameState, intent: PlayerIntent, dt: number): StepResult {
  if (s.phase !== 'playing' || !Number.isFinite(dt) || dt <= 0 || dt > MAX_STEP_DT) return { state: s, events: [] }
  const events: GameEvent[] = []
  const wasProtected = isProtected(s)
  const heading = turnToward(s.player.heading, intentHeading(s.player.points[0], s.player.heading, intent), TURN_RATE * dt)
  let player: Snake
  if (wasProtected) {
    const head = s.player.points[0]
    const clamped = {
      x: Math.max(SNAKE_RADIUS, Math.min(s.arena.width - SNAKE_RADIUS, head.x + PLAYER_SPEED * dt * Math.cos(heading))),
      y: Math.max(SNAKE_RADIUS, Math.min(s.arena.height - SNAKE_RADIUS, head.y + PLAYER_SPEED * dt * Math.sin(heading))),
    }
    player = advanceSnake({ ...s.player, points: [clamped, ...s.player.points.slice(1)] }, heading, 0)
  } else player = advanceSnake(s.player, heading, PLAYER_SPEED * dt)
  const motionSnapshot = { ...s, player }
  const state: GameState = {
    ...motionSnapshot,
    opponents: s.opponents.map(o => advanceSnake(o,
      turnToward(o.heading, opponentHeading(motionSnapshot, o.id), TURN_RATE * dt), OPPONENT_SPEED * dt)) as GameState['opponents'],
    food: s.food.slice(),
  }
  const eat = (id: SnakeId) => {
    const index = state.opponents.findIndex(o => o.id === id)
    let snake = id === 'player' ? state.player : state.opponents[index]
    for (let i = 0; i < state.food.length; i++) {
      const pos = state.food[i]
      if (dist2(snake.points[0], pos) > (SNAKE_RADIUS + FOOD_RADIUS) ** 2) continue
      snake = growSnake(snake, GROWTH_PER_PELLET, id === 'player' ? Infinity : OPPONENT_MAX_LENGTH)
      if (id === 'player') { state.player = snake; state.score += POINTS_PER_PELLET }
      else state.opponents[index] = snake
      events.push({ type: 'FoodEaten', snakeId: id, pos })
      const spot = findClearSpot(state, state.rng, 0)
      state.rng = spot.rng
      state.food[i] = spot.pos
    }
  }
  eat('player')
  const awards = awardMilestones(state.score, state.lives, state.milestonesAwarded)
  for (let i = 1; i <= awards.awarded; i++) events.push({ type: 'ExtraLife', lives: state.lives + i })
  state.lives = awards.lives
  state.milestonesAwarded = awards.milestonesAwarded
  for (const o of state.opponents) eat(o.id)

  // Detect every hit before resolving any snake, so replacements cannot erase a hit.
  const playerHit = !wasProtected && (hitsBoundary(state.player.points[0], SNAKE_RADIUS, state.arena)
    || state.opponents.some(o => headHitsSnake(state.player.points[0], SNAKE_RADIUS, o)))
  const opponentHits = state.opponents.map(o => hitsBoundary(o.points[0], SNAKE_RADIUS, state.arena)
    || state.opponents.some(q => q.id !== o.id && headHitsSnake(o.points[0], SNAKE_RADIUS, q))
    || (!wasProtected && headHitsSnake(o.points[0], SNAKE_RADIUS, state.player)))
  let respawned = false
  if (playerHit) {
    state.lives -= 1
    events.push({ type: 'LifeLost', pos: state.player.points[0] })
    if (state.lives > 0) {
      const spot = findClearSpot(state, state.rng, RESPAWN_CLEARANCE, 'player')
      state.rng = spot.rng
      state.player = layoutSnake('player', spot.pos, spot.heading, START_LENGTH)
      state.protectedFor = PROTECTION_SECONDS
      respawned = true
      events.push({ type: 'PlayerRespawned', pos: spot.pos })
    } else {
      state.phase = 'gameOver'
      events.push({ type: 'GameOver', score: state.score })
    }
  }
  for (let i = 0; i < state.opponents.length; i++) {
    if (!opponentHits[i]) continue
    const old = state.opponents[i]
    const spot = findClearSpot(state, state.rng, RESPAWN_CLEARANCE, old.id)
    state.rng = spot.rng
    state.opponents[i] = layoutSnake(old.id, spot.pos, spot.heading, START_LENGTH)
    events.push({ type: 'OpponentRespawned', id: old.id, from: old.points[0], to: spot.pos })
  }
  if (!respawned) {
    state.protectedFor = Math.max(0, state.protectedFor - dt)
    if (state.protectedFor <= PROTECTION_EPSILON) state.protectedFor = 0
  }
  return { state, events }
}
