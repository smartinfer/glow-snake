import { expect, test, vi } from 'vitest'
import * as g from './index'
import type { GameState, PlayerIntent, Snake, Vec } from './types'

// T53: boundary: source inventory is exact and imports are local
// T54: boundary: no forbidden globals in core sources
// T55: boundary: a full run calls no clock or random source

const raw = (import.meta as unknown as { glob: (p: string, o: { query: string; import: string; eager: boolean }) => Record<string, string> })
  .glob('./*.ts', { query: '?raw', import: 'default', eager: true })
const sources = Object.fromEntries(Object.entries(raw).filter(([name]) => !name.endsWith('.test.ts')))
test('boundary: source inventory is exact and imports are local', () => {
  expect(Object.keys(sources).map(p => p.slice(2)).sort()).toEqual(['types', 'config', 'vec', 'rng', 'steering', 'snake', 'collision', 'spawn', 'ai', 'rules', 'world', 'index'].map(p => p + '.ts').sort())
  for (const source of Object.values(sources)) {
    expect(typeof source).toBe('string'); expect(source.length).toBeGreaterThan(0)
    const imports = [...source.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g)]
    for (const match of imports) expect(match[1]).toMatch(/^\.\/[a-z]+$/)
  }
  expect(sources['./world.ts']).toContain('export function step')
  expect(sources['./config.ts']).toContain('STEP_DT')
})
test('boundary: no forbidden globals in core sources', () => {
  const forbidden = ['Math\\.random', 'Date', 'performance', 'window', 'document', 'globalThis', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'fetch', 'XMLHttpRequest', 'WebSocket', 'AudioContext', 'console', 'process', 'require']
  for (const source of Object.values(sources)) for (const token of forbidden) expect(source).not.toMatch(new RegExp('\\b' + token + '\\b'))
})
test('boundary: a full run calls no clock or random source', () => {
  const random = vi.spyOn(Math, 'random'), date = vi.spyOn(Date, 'now'), perf = vi.spyOn(performance, 'now')
  let counts: number[]
  try {
    let s = g.start(g.createGame(1))
    for (let i = 0; i < 1200; i++) {
      s = g.step(s, { kind: 'none' }, g.STEP_DT).state
      if (s.phase === 'gameOver') s = g.restart(s)
    }
    s = { ...s, lives: 1, protectedFor: 0, player: g.layoutSnake('player', { x: 9, y: 500 }, Math.PI, g.START_LENGTH), food: Array.from({ length: g.FOOD_COUNT }, () => ({ x: 1400, y: 900 })) }
    const over = g.step(s, { kind: 'none' }, g.STEP_DT).state
    const restarted = g.restart(over)
    counts = [random.mock.calls.length, date.mock.calls.length, perf.mock.calls.length]
    expect(over.phase).toBe('gameOver'); expect(restarted.phase).toBe('playing')
  } finally { random.mockRestore(); date.mockRestore(); perf.mockRestore() }
  expect(counts).toEqual([0, 0, 0])
})
