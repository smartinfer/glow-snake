import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T31: rules: awardMilestones table
// T32: rules: milestones are not re-awarded after a respawn
// T33: rules: phase table and no-op identities
// T34: rules: restart resets the game and carries the rng forward
// T35: rules: protection counts down to exactly 0 after 240 steps

function safe(s: GameState): GameState {
  return { ...s, player: g.layoutSnake('player', { x: 800, y: 500 }, 0, g.START_LENGTH),
    opponents: s.opponents.map((o, i) => g.layoutSnake(o.id, { x: 300 + 500 * i, y: 200 }, 0, g.START_LENGTH)) as GameState['opponents'],
    food: Array.from({ length: g.FOOD_COUNT }, () => ({ x: 1400, y: 900 })) }
}
function crash(s: GameState) {
  return g.step({ ...safe(s), protectedFor: 0, player: g.layoutSnake('player', { x: 9, y: 500 }, Math.PI, g.START_LENGTH) }, { kind: 'none' }, g.STEP_DT)
}
test('rules: awardMilestones table', () => {
  for (const [score, lives, m, l, n, awarded] of [[0,3,0,3,0,0], [20,3,0,3,0,0], [30,3,0,4,1,1], [30,4,1,4,1,0], [59,4,1,4,1,0], [60,4,1,5,2,1], [90,3,1,5,3,2]]) expect(g.awardMilestones(score,lives,m)).toEqual({ lives:l, milestonesAwarded:n, awarded })
})
test('rules: milestones are not re-awarded after a respawn', () => {
  let s = safe(g.start(g.createGame(1)))
  s.score = 20; s.food[0] = { x: 801, y: 500 }
  let r = g.step(s, { kind: 'none' }, g.STEP_DT)
  expect(r.state.lives).toBe(4); expect(r.state.milestonesAwarded).toBe(1)
  r = crash(r.state)
  expect(r.state.lives).toBe(3)
  expect(r.events.some(e => e.type === 'PlayerRespawned')).toBe(true)
  for (let i = 0; i < 300; i++) {
    r = g.step(safe(r.state), { kind: 'none' }, g.STEP_DT)
    expect(r.state.lives).toBe(3); expect(r.state.milestonesAwarded).toBe(1)
    expect(r.events.filter(e => e.type === 'ExtraLife')).toEqual([])
  }
})
test('rules: phase table and no-op identities', () => {
  const ready = g.createGame(1), playing = g.start(ready), over: GameState = { ...playing, phase: 'gameOver', lives: 0 }
  expect(playing.phase).toBe('playing'); expect(playing).not.toBe(ready)
  expect({ ...playing, phase: 'ready' }).toEqual(ready)
  for (const s of [playing, over]) expect(g.start(s)).toBe(s)
  for (const s of [ready, playing]) expect(g.restart(s)).toBe(s)
  for (const s of [ready, over]) {
    const r = g.step(s, { kind: 'none' }, g.STEP_DT)
    expect(r.state).toBe(s); expect(r.events).toEqual([])
  }
})
test('rules: restart resets the game and carries the rng forward', () => {
  const original = g.start(g.createGame(1))
  const s: GameState = { ...original, phase: 'gameOver', score: 40, lives: 0, milestonesAwarded: 1 }
  const r = g.restart(s)
  expect(r).toMatchObject({ phase: 'playing', score: 0, lives: g.START_LIVES, milestonesAwarded: 0, protectedFor: 0, arena: s.arena })
  expect(r.food).toHaveLength(g.FOOD_COUNT); expect(r.opponents).toHaveLength(g.OPPONENT_COUNT)
  expect(r).toEqual(g.restart(structuredClone(s)))
  expect(r).toEqual(g.start(g.createGame(s.rng.s, s.arena)))
  expect(r.opponents).not.toEqual(original.opponents); expect(r.food).not.toEqual(original.food)
})
test('rules: protection counts down to exactly 0 after 240 steps', () => {
  let s = crash(g.start(g.createGame(1))).state
  expect(s.protectedFor).toBe(g.PROTECTION_SECONDS)
  for (let k = 1; k <= 240; k++) {
    s = g.step(safe(s), { kind: 'none' }, g.STEP_DT).state
    if (k < 240) { expect(s.protectedFor).toBeGreaterThan(0); expect(g.isProtected(s)).toBe(true) }
    else { expect(s.protectedFor).toBe(0); expect(g.isProtected(s)).toBe(false) }
  }
})
