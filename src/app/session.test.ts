import { createSession } from './session';
import { createNullAudio, type MusicMode } from '../audio/port';
import { STEP_DT, step, isProtected, layoutSnake, type GameState } from '../game';
import { scriptedCore, pinWorld, pellet, collision, wall } from '../testkit';
function setup(plan: (s: GameState, k: number) => GameState = pinWorld) { const audio = createNullAudio(), core = scriptedCore(plan), session = createSession({ audio, core, seed: 2026 }); return { audio, core, session }; }
const tick = (s: ReturnType<typeof createSession>) => s.tick({ kind: 'none' }, STEP_DT);
// T30
test("session: a new session is ready with page defaults", async () => {
    const { session: s, audio } = setup();
    expect(s.getSnapshot()).toEqual({ phase: 'ready', score: 0, lives: 3, best: 0, protectedFor: 0, musicMode: 'arcade', volume: .6, audioAvailable: false, announcement: '', newBest: false, storageStatus: 'unavailable' });
    expect(audio.calls).toEqual([{ op: 'setVolume', volume: .6 }]);
});
// T31
test("session: start unlocks audio once and starts the game", async () => {
    const { session: s, audio } = setup();
    const a = s.start(), b = s.start();
    expect(a).toBe(b);
    await Promise.all([a, b]);
    expect(s.getSnapshot()).toMatchObject({ phase: 'playing', announcement: 'Game started. Lives: 3' });
    expect(audio.calls).toEqual([{ op: 'setVolume', volume: .6 }, { op: 'unlock' }, { op: 'setMusic', mode: 'arcade' }]);
    await s.start();
    expect(audio.calls).toHaveLength(3);
    const bad = createNullAudio();
    bad.unlock = () => Promise.reject(new Error('no sound'));
    const other = createSession({ audio: bad, seed: 2026 });
    await other.start();
    expect(other.getSnapshot()).toMatchObject({ phase: 'playing', audioAvailable: false });
});
// T32
test("session: tick delegates to the core step and returns its events", async () => {
    const s = createSession({ audio: createNullAudio(), seed: 1 });
    const before = s.game();
    expect(tick(s)).toEqual([]);
    expect(s.game()).toBe(before);
    await s.start();
    const expected = step(s.game(), { kind: 'none' }, STEP_DT);
    expect(tick(s)).toEqual(expected.events);
    expect(s.game()).toEqual(expected.state);
    expect(s.game().player.points[0].x).toBeCloseTo(800 + 200 / 120, 9);
    expect(s.game().player.points[0].y).toBe(500);
    const { session: t } = setup(s => ({ ...pinWorld(s), score: 40 }));
    await t.start();
    tick(t);
    expect(t.getSnapshot().score).toBe(40);
});
// T33
test("session: food raises score by 10 and best follows live", async () => {
    const { session: s, audio } = setup((s, k) => { s = pinWorld(s); return k === 0 ? pellet(s) : { ...s, food: [s.opponents[0].points[0], ...s.food.slice(1)] }; });
    await s.start();
    tick(s);
    expect(s.getSnapshot()).toMatchObject({ score: 10, best: 10, newBest: true });
    expect(s.game().player.points).toHaveLength(15);
    expect(audio.calls.filter(c => c.op === 'playSfx')).toEqual([{ op: 'playSfx', kind: 'eat' }]);
    tick(s);
    expect(s.getSnapshot().score).toBe(10);
    expect(audio.calls.filter(c => c.op === 'playSfx')).toHaveLength(1);
});
// T34
test("session: milestone life, collision cost and respawn reach the snapshot", async () => {
    const { session: s, audio } = setup((s, k) => k === 0 ? pellet({ ...pinWorld(s), score: 20 }) : collision(pinWorld(s)));
    await s.start();
    tick(s);
    expect(s.getSnapshot()).toMatchObject({ score: 30, lives: 4, announcement: 'Extra life! Lives: 4' });
    tick(s);
    expect(s.getSnapshot()).toMatchObject({ score: 30, lives: 3, protectedFor: 2, announcement: 'Lost a life — shield on for 2 seconds. Lives: 3' });
    expect(s.game().player.points).toHaveLength(12);
    expect(audio.calls.filter(c => c.op === 'playSfx')).toEqual([{ op: 'playSfx', kind: 'eat' }, { op: 'playSfx', kind: 'extraLife' }, { op: 'playSfx', kind: 'lifeLost' }, { op: 'playSfx', kind: 'respawn' }]);
    const { session: b } = setup(s => wall({ ...pinWorld(s), score: 20 }));
    await b.start();
    tick(b);
    expect(b.getSnapshot()).toMatchObject({ score: 20, lives: 2 });
});
// T35
test("session: the shield countdown in the snapshot ends exactly at 2 s", async () => {
    for (const hitAt of [239, 242]) {
        const { session: s } = setup((s, k) => { s = pinWorld(s); return k === 0 ? wall(s) : k === hitAt ? collision(s) : s; });
        await s.start();
        tick(s);
        expect(s.getSnapshot().protectedFor).toBe(2);
        let prior = 2;
        for (let k = 1; k <= 240; k++) {
            tick(s);
            const expected = isProtected(s.game()) ? Math.ceil(s.game().protectedFor * 10) / 10 : 0;
            expect(s.getSnapshot().protectedFor).toBe(expected);
            expect(expected).toBeLessThanOrEqual(prior);
            prior = expected;
            if (k === 239) {
                expect(expected).toBe(.1);
                expect(s.getSnapshot().lives).toBe(2);
            }
        }
        expect(s.getSnapshot().protectedFor).toBe(0);
        tick(s);
        tick(s);
        expect(s.getSnapshot().lives).toBe(hitAt === 242 ? 1 : 2);
    }
});
// T36
test("session: the snapshot is stable when nothing HUD-visible changes", async () => {
    const { session: s } = setup((s, k) => k >= 50 ? pellet(pinWorld(s)) : pinWorld(s));
    await s.start();
    const before = s.getSnapshot(), fn = vi.fn(), off = s.subscribe(fn);
    for (let i = 0; i < 50; i++)
        tick(s);
    expect(s.getSnapshot()).toBe(before);
    expect(fn).not.toHaveBeenCalled();
    tick(s);
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    off();
    tick(s);
    expect(fn).toHaveBeenCalledTimes(1);
});
// T37
test("session: the last life gives gameOver, and restart keeps the page best", async () => {
    const { session: s, audio } = setup(s => wall({ ...pinWorld(s), lives: 1, score: 30, milestonesAwarded: 1 }));
    const ready = s.game(), listener = vi.fn();
    s.subscribe(listener);
    s.restart();
    expect(s.game()).toBe(ready);
    expect(listener).not.toHaveBeenCalled();
    await s.start();
    tick(s);
    expect(s.getSnapshot()).toMatchObject({ phase: 'gameOver', best: 30, announcement: 'Game over. Final score 30' });
    expect(audio.calls.filter(c => c.op === 'playSfx')).toEqual([{ op: 'playSfx', kind: 'lifeLost' }, { op: 'playSfx', kind: 'gameOver' }]);
    s.restart();
    expect(s.getSnapshot()).toMatchObject({ phase: 'playing', score: 0, lives: 3, best: 30, newBest: false });
    const g = s.game(), n = listener.mock.calls.length;
    s.restart();
    expect(s.game()).toBe(g);
    expect(listener).toHaveBeenCalledTimes(n);
});
// T38
test("session: self-crossing costs no life", async () => {
    const { session: s, audio } = setup(s => { s = pinWorld(s); return { ...s, player: { ...s.player, points: [s.player.points[8], ...s.player.points.slice(1)] } }; });
    await s.start();
    tick(s);
    expect(s.getSnapshot().lives).toBe(3);
    expect(audio.calls.filter(c => c.op === 'playSfx')).toEqual([]);
});
// T39
test("session: crashed opponents are replaced and three remain", async () => {
    const { session: s, audio } = setup(s => { s = pinWorld(s); return { ...s, opponents: [s.opponents[0], layoutSnake('opp-2', { x: 1599, y: 500 }, 0, 12), s.opponents[2]] }; });
    await s.start();
    expect(tick(s).filter(e => e.type === 'OpponentRespawned')).toEqual([expect.objectContaining({ type: 'OpponentRespawned', id: 'opp-2' })]);
    expect(s.game().opponents.map(o => o.id)).toEqual(['opp-1', 'opp-2', 'opp-3']);
    expect(audio.calls.filter(c => c.op === 'playSfx')).toEqual([]);
});
// T40
test("session: music and volume are page-live and reach the audio port", async () => {
    const { session: s, audio } = setup();
    s.selectMusic('ambient');
    expect(s.getSnapshot().musicMode).toBe('ambient');
    expect(audio.calls.at(-1)).toEqual({ op: 'setMusic', mode: 'ambient' });
    const n = audio.calls.length;
    s.selectMusic('local-file' as MusicMode);
    expect(audio.calls).toHaveLength(n);
    for (const [v, want] of [[.65, .65], [1.7, 1], [-1, 0]]) {
        s.setVolume(v);
        expect(s.getSnapshot().volume).toBe(want);
        expect(audio.calls.at(-1)).toEqual({ op: 'setVolume', volume: want });
    }
    const m = audio.calls.length;
    s.setVolume(NaN);
    expect(audio.calls).toHaveLength(m);
});
