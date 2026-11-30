import type { Vec } from './types'

export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })
export const scale = (a: Vec, n: number): Vec => ({ x: a.x * n, y: a.y * n })
export const len = (a: Vec): number => Math.hypot(a.x, a.y)
export const dist2 = (a: Vec, b: Vec): number => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
export const fromAngle = (a: number): Vec => ({ x: Math.cos(a), y: Math.sin(a) })
