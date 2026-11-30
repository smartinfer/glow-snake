import { createParticles, emit, updateParticles, liveCount, PARTICLE_LIFE } from './particles';
// T17
test("particles: the pool never grows beyond 256", async () => {
    const p = createParticles(256), a = p.particles;
    emit(p, { x: 0, y: 0 }, 'cyan', 1000, 100);
    expect(liveCount(p)).toBe(256);
    for (let i = 0; i < 4; i++)
        emit(p, { x: 0, y: 0 }, 'cyan', 100, 100);
    expect(p.particles).toBe(a);
    expect(a).toHaveLength(256);
    expect(liveCount(p)).toBe(256);
});
// T18
test("particles: particles move, fade and expire", async () => {
    const p = createParticles(256);
    emit(p, { x: 100, y: 100 }, 'cyan', 8, 100);
    expect(liveCount(p)).toBe(8);
    updateParticles(p, .1);
    for (const q of p.particles.slice(0, 8)) {
        expect(Math.hypot(q.x - 100, q.y - 100)).toBeGreaterThan(0);
        expect(Math.hypot(q.x - 100, q.y - 100)).toBeLessThanOrEqual(10 + 1e-9);
        expect(q.life).toBeCloseTo(.7);
        expect(Math.hypot(q.vx, q.vy)).toBeLessThan(100);
    }
    updateParticles(p, PARTICLE_LIFE);
    expect(liveCount(p)).toBe(0);
});
// T19
test("particles: invalid counts and dt are ignored", async () => {
    const p = createParticles(256);
    emit(p, { x: 1, y: 1 }, 'cyan', 3, 100);
    const before = structuredClone(p);
    for (const n of [0, -3, NaN])
        emit(p, { x: 0, y: 0 }, 'red', n, 100);
    for (const dt of [NaN, 0, -1])
        updateParticles(p, dt);
    expect(p).toEqual(before);
});
