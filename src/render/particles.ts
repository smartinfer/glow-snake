import type { Vec } from '../game';
export const PARTICLE_CAPACITY = 256;
export const PARTICLE_LIFE = 0.8;
export type Particle = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
};
export type ParticlePool = {
    readonly capacity: number;
    readonly particles: Particle[];
    cursor: number;
};
export function createParticles(capacity: number): ParticlePool { return { capacity, particles: Array.from({ length: capacity }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, color: '' })), cursor: 0 }; }
export function emit(pool: ParticlePool, at: Vec, color: string, count: number, speed: number): void {
    const n = Number.isFinite(count) ? Math.min(pool.capacity, Math.max(0, Math.floor(count))) : 0;
    for (let i = 0; i < n; i++) {
        const theta = 2 * Math.PI * i / n + 0.5 * pool.cursor;
        Object.assign(pool.particles[pool.cursor], { ...at, vx: speed * Math.cos(theta), vy: speed * Math.sin(theta), life: PARTICLE_LIFE, color });
        pool.cursor = (pool.cursor + 1) % pool.capacity;
    }
}
export function updateParticles(pool: ParticlePool, dt: number): void { if (!Number.isFinite(dt) || dt <= 0)
    return; for (const p of pool.particles)
    if (p.life > 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.1 ** dt;
        p.vy *= 0.1 ** dt;
        p.life -= dt;
    } }
export function liveCount(pool: ParticlePool): number { return pool.particles.filter(p => p.life > 0).length; }
