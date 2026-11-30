import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T01: rng: same seed yields the same sequence
// T02: rng: values are in [0,1) and the input state is not mutated
// T03: rng: non-finite seed is coerced deterministically

test('rng: same seed yields the same sequence', () => {
  const sequence = (seed: number, n: number) => {
    let rng = g.seedRng(seed)
    return Array.from({ length: n }, () => { const r = g.nextFloat(rng); rng = r.rng; return r.value })
  }
  expect(sequence(42, 1000)).toEqual(sequence(42, 1000))
  expect(sequence(42, 3)).not.toEqual(sequence(43, 3))
})

test('rng: values are in [0,1) and the input state is not mutated', () => {
  let rng = g.seedRng(42)
  for (let i = 0; i < 10000; i++) {
    const before = { ...rng }
    Object.freeze(rng)
    const result = g.nextFloat(rng)
    expect(result.value).toBeGreaterThanOrEqual(0)
    expect(result.value).toBeLessThan(1)
    expect(rng).toEqual(before)
    expect(result.rng).not.toBe(rng)
    rng = result.rng
  }
})

test('rng: non-finite seed is coerced deterministically', () => {
  for (const seed of [NaN, Infinity, -Infinity]) expect(g.seedRng(seed)).toEqual(g.seedRng(0))
})
