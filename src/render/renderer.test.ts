import { createRenderer } from './renderer';
import { SNAKE_COLORS, EYE_WHITE, PUPIL, SHIELD_COLOR, SPACE_COLOR, FENCE_COLOR, FOOD_COLOR } from './palette';
import { fitViewport, arenaTransform } from './viewport';
import { createGame, start, step, STEP_DT, PLAYER_SPEED, SNAKE_RADIUS, type GameEvent } from '../game';
import { recordingContext } from '../testkit';
const state = () => start(createGame(2026));
function setup(reducedMotion = false) { const r = recordingContext(), sprite = recordingContext(); const renderer = createRenderer(r.canvas, { reducedMotion, createCanvas: () => ({ canvas: sprite.canvas, ctx: sprite.ctx }) })!; return { ...r, renderer }; }
const events: GameEvent[] = [{ type: 'FoodEaten', snakeId: 'player', pos: { x: 800, y: 500 } }, { type: 'ExtraLife', lives: 4 }, { type: 'LifeLost', pos: { x: 800, y: 500 } }, { type: 'PlayerRespawned', pos: { x: 800, y: 500 } }, { type: 'OpponentRespawned', id: 'opp-1', from: { x: 1, y: 1 }, to: { x: 400, y: 400 } }, { type: 'GameOver', score: 30 }];
// T20
test("renderer: returns null when the canvas has no 2D context", async () => {
    for (const getContext of [() => null, () => undefined, () => { throw new Error('unavailable'); }])
        expect(createRenderer({ getContext } as unknown as HTMLCanvasElement, { reducedMotion: false })).toBeNull();
});
// T21
test("renderer: four snakes in four distinct palette colours with eyes and pupils", async () => {
    const r = setup(), s = state();
    r.renderer.resize(fitViewport(1600, 1000, 1, s.arena));
    r.renderer.draw(s, 500);
    expect(new Set(Object.values(SNAKE_COLORS)).size).toBe(4);
    for (const snake of [s.player, ...s.opponents]) {
        const h = snake.points[0];
        expect(r.calls.some(c => c.op === 'stroke' && c.strokeStyle === SNAKE_COLORS[snake.id])).toBe(true);
        expect(r.calls.some(c => c.op === 'arc' && c.fillStyle === SNAKE_COLORS[snake.id] && c.args[0] === h.x && c.args[1] === h.y)).toBe(true);
        for (const color of [EYE_WHITE, PUPIL]) {
            const eyes = r.calls.filter(c => c.op === 'arc' && c.fillStyle === color && Math.hypot(Number(c.args[0]) - h.x, Number(c.args[1]) - h.y) <= SNAKE_RADIUS);
            expect(eyes).toHaveLength(2);
            if (color === EYE_WHITE)
                for (const e of eyes)
                    expect(Number(e.args[2])).toBeGreaterThanOrEqual(.35 * SNAKE_RADIUS);
        }
    }
    r.calls.length = 0;
    r.renderer.draw(s, 60);
    for (const snake of [s.player, ...s.opponents]) {
        const h = snake.points[0];
        expect(r.calls.filter(c => c.op === 'arc' && c.fillStyle === EYE_WHITE && Math.hypot(Number(c.args[0]) - h.x, Number(c.args[1]) - h.y) <= SNAKE_RADIUS)).toHaveLength(snake.id === 'player' ? 0 : 2);
    }
});
// T22
test("renderer: every pellet gets an additive glow sprite", async () => {
    const r = setup(), s = state();
    r.renderer.draw(s, 500);
    const glows = r.calls.filter(c => c.op === 'drawImage');
    expect(glows).toHaveLength(20);
    for (const p of s.food) {
        const glow = glows.find(c => Math.abs(Number(c.args[1]) + Number(c.args[3]) / 2 - p.x) < 1e-6 && Math.abs(Number(c.args[2]) + Number(c.args[4]) / 2 - p.y) < 1e-6)!;
        expect(glow.args).toHaveLength(5);
        expect(glow.globalCompositeOperation).toBe('lighter');
        expect(Number(glow.args[3])).toBeGreaterThanOrEqual(32);
        expect(Number(glow.args[3])).toBeLessThanOrEqual(40);
        expect(r.calls.some(c => c.op === 'arc' && c.fillStyle === FOOD_COLOR && c.args[0] === p.x && c.args[1] === p.y)).toBe(true);
    }
});
// T23
test("renderer: background layers and energy fence are drawn every frame and drift over time", async () => {
    const lengths: number[] = [];
    for (const reduced of [false, true]) {
        const r = setup(reduced), s = state(), v = fitViewport(1600, 1000, 1, s.arena);
        r.renderer.resize(v);
        const before = [];
        for (const time of [0, 1000]) {
            r.calls.length = 0;
            r.renderer.draw(s, time);
            const fill = r.calls.find(c => c.op === 'fillRect')!;
            expect(fill.args).toEqual([0, 0, 1600, 1000]);
            expect(fill.fillStyle).toBe(SPACE_COLOR);
            expect(fill.transform).toEqual([1, 0, 0, 1, 0, 0]);
            const fence = r.calls.findIndex(c => c.op === 'strokeRect');
            expect(r.calls[fence]).toMatchObject({ args: [0, 0, 1600, 1000], strokeStyle: FENCE_COLOR, transform: arenaTransform(v) });
            before.push(r.calls.slice(0, fence));
        }
        expect(before[0]).not.toEqual(before[1]);
        lengths.push(before[0].length);
    }
    expect(lengths[0]).toBe(lengths[1]);
});
// T24
test("renderer: events produce particle bursts with the frozen counts; reduced motion keeps fewer but visible", async () => {
    for (const reduced of [false, true]) {
        const counts = reduced ? [5, 8, 12, 8, 6, 0] : [16, 24, 40, 24, 20, 0];
        events.forEach((e, i) => { const r = setup(reduced); r.renderer.onEvents([e]); expect(r.renderer.liveParticles()).toBe(counts[i]); });
        const r = setup(reduced);
        r.renderer.onEvents(events);
        expect(r.renderer.liveParticles()).toBe(counts.reduce((a, b) => a + b, 0));
        for (let i = 0; i < 20; i++)
            r.renderer.onEvents(events);
        expect(r.renderer.liveParticles()).toBe(256);
    }
});
// T25
test("renderer: ambient particles appear without events", async () => {
    for (const reduced of [false, true]) {
        const r = setup(reduced), s = state();
        for (let i = 0; i < 60; i++)
            r.renderer.draw(s, i * 16);
        expect(r.renderer.liveParticles()).toBeGreaterThanOrEqual(1);
        r.renderer.onEvents([events[2]]);
        for (let i = 60; i < 125; i++)
            r.renderer.draw(s, i * 16);
        expect(r.renderer.liveParticles()).toBeLessThan(40);
    }
});
// T26
test("renderer: the protected player gets a shield ring only while protected", async () => {
    const r = setup(), s = { ...state(), protectedFor: 1.5 }, h = s.player.points[0];
    r.renderer.draw(s, 500);
    const ring = r.calls.find(c => c.op === 'arc' && c.strokeStyle === SHIELD_COLOR)!;
    expect(Math.hypot(Number(ring.args[0]) - h.x, Number(ring.args[1]) - h.y)).toBeLessThanOrEqual(1);
    expect(Number(ring.args[2])).toBeGreaterThanOrEqual(16);
    expect(r.calls.some(c => c.op === 'stroke' && c.strokeStyle === SNAKE_COLORS.player && c.globalAlpha <= .7)).toBe(true);
    r.calls.length = 0;
    r.renderer.draw({ ...s, protectedFor: 0 }, 600);
    expect(r.calls.some(c => c.strokeStyle === SHIELD_COLOR)).toBe(false);
});
// T27
test("renderer: positions are drawn at full precision, not snapped to a grid", async () => {
    const r = setup(), s = state();
    s.player = { ...s.player, points: [{ x: 800.37, y: 500.21 }, ...s.player.points.slice(1)] };
    const v = fitViewport(1600, 1000, 1, s.arena);
    r.renderer.resize(v);
    r.renderer.draw(s, 500);
    const head = () => r.calls.find(c => c.op === 'arc' && c.fillStyle === SNAKE_COLORS.player)!;
    expect(head().args.slice(0, 2)).toEqual([800.37, 500.21]);
    expect(head().transform).toEqual(arenaTransform(v));
    r.calls.length = 0;
    r.renderer.draw(step(s, { kind: 'none' }, STEP_DT).state, 510);
    expect(Number(head().args[0]) - 800.37).toBeCloseTo(PLAYER_SPEED * STEP_DT, 9);
    expect(Number(head().args[1])).toBe(500.21);
    expect(PLAYER_SPEED * STEP_DT).toBeLessThan(2);
});
// T28
test("renderer: resize applies the viewport transform", async () => {
    const r = setup(), s = state(), v = fitViewport(480, 800, 2, s.arena);
    r.renderer.resize(v);
    r.renderer.draw(s, 500);
    expect(r.calls.find(c => c.op === 'strokeRect')!.transform).toEqual([.6, 0, 0, .6, 0, 500]);
    expect(r.calls.find(c => c.op === 'fillRect')!.args).toEqual([0, 0, 960, 1600]);
});
