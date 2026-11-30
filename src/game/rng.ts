import type { RngState } from './types'

export function seedRng(seed: number): RngState {
  return { s: seed >>> 0 }
}

export function nextFloat(rng: RngState): { value: number; rng: RngState } {
  const a = (rng.s + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, rng: { s: a >>> 0 } }
}
