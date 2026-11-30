import { createSession } from './session';
import { createNullAudio, type MusicMode } from '../audio/port';
import { STEP_DT, type GameState } from '../game';
import { scriptedCore, pinWorld, pellet, wall } from '../testkit';
import { createPreferenceStore, createMemoryStore, type PreferenceStore } from '../storage/store';
import { fakeStorage, throwingStorage, failAfterWrites, type FakeStorage } from '../storage/fakeStorage';
import { PREFS_KEY, parsePrefs, serializePrefs } from '../storage/prefs';
const restored = { bestScore: 120, musicMode: 'retro8bit' as const, volume: 0.35 };
const tick = (s: ReturnType<typeof createSession>) => s.tick({ kind: 'none' }, STEP_DT);
function setup(store?: PreferenceStore) {
    let plan: (s: GameState, k: number) => GameState = s => pellet(pinWorld(s));
    const audio = createNullAudio(), core = scriptedCore((s, k) => plan(s, k)), session = createSession({ audio, core, store, seed: 2026 });
    return { session, audio, core, setPlan(p: typeof plan) { plan = p; } };
}
const writes = (f: FakeStorage) => f.calls.filter(c => c.op === 'setItem' && c.key === PREFS_KEY);
beforeEach(() => localStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
// T16
test("session+store: a new session applies stored best, mode and volume", async () => {
    const t = setup(createPreferenceStore(fakeStorage({ initial: { [PREFS_KEY]: serializePrefs(restored) } })));
    expect(t.session.getSnapshot()).toMatchObject({ best: 120, musicMode: 'retro8bit', volume: 0.35, storageStatus: 'saving', newBest: false, phase: 'ready' });
    expect(t.audio.calls).toEqual([{ op: 'setVolume', volume: 0.35 }]); await t.session.start();
    expect(t.audio.calls).toEqual([{ op: 'setVolume', volume: 0.35 }, { op: 'unlock' }, { op: 'setMusic', mode: 'retro8bit' }]);
});
// T17
test("session+store: a new best is saved before the tick returns and survives a new session", async () => {
    const t = setup(createPreferenceStore(window.localStorage)); await t.session.start();
    tick(t.session); expect(parsePrefs(localStorage.getItem(PREFS_KEY)).bestScore).toBe(10);
    tick(t.session); expect(parsePrefs(localStorage.getItem(PREFS_KEY)).bestScore).toBe(20);
    expect(setup(createPreferenceStore(window.localStorage)).session.getSnapshot()).toMatchObject({ best: 20, newBest: false });
});
// T18
test("session+store: ticks that do not raise best, start and restart never write", async () => {
    const f = fakeStorage({ initial: { [PREFS_KEY]: serializePrefs({ ...restored, bestScore: 50 }) } }), t = setup(createPreferenceStore(f));
    await t.session.start(); expect(writes(f)).toHaveLength(0);
    for (let i = 1; i <= 5; i++) { tick(t.session); expect(t.session.getSnapshot().score).toBe(i * 10); expect(writes(f)).toHaveLength(0); }
    tick(t.session); expect(writes(f)).toHaveLength(1); expect(parsePrefs(writes(f)[0].value!).bestScore).toBe(60);
    t.setPlan(s => wall({ ...pinWorld(s), lives: 1 })); tick(t.session); expect(t.session.getSnapshot().phase).toBe('gameOver');
    t.session.restart(); expect(writes(f)).toHaveLength(1); expect(t.session.getSnapshot().phase).toBe('playing');
});
// T19
test("session+store: music and volume changes save at once and are restored", async () => {
    const t = setup(createPreferenceStore(window.localStorage)); const write = vi.spyOn(Storage.prototype, 'setItem');
    t.session.selectMusic('ambient'); expect(parsePrefs(localStorage.getItem(PREFS_KEY)).musicMode).toBe('ambient'); expect(write).toHaveBeenCalledTimes(1);
    t.session.setVolume(0.35); expect(parsePrefs(localStorage.getItem(PREFS_KEY)).volume).toBe(0.35); expect(write).toHaveBeenCalledTimes(2);
    const raw = localStorage.getItem(PREFS_KEY);
    t.session.selectMusic('local-file' as MusicMode); for (const v of [NaN, Infinity, -Infinity]) t.session.setVolume(v);
    expect(localStorage.getItem(PREFS_KEY)).toBe(raw); expect(write).toHaveBeenCalledTimes(2);
    t.session.setVolume(1.7); expect(parsePrefs(localStorage.getItem(PREFS_KEY)).volume).toBe(1); expect(write).toHaveBeenCalledTimes(3);
    const reopened = setup(createPreferenceStore(window.localStorage)); expect(reopened.session.getSnapshot()).toMatchObject({ musicMode: 'ambient', volume: 1 }); expect(reopened.audio.calls).toEqual([{ op: 'setVolume', volume: 1 }]);
    await reopened.session.start(); expect(reopened.audio.calls.at(-1)).toEqual({ op: 'setMusic', mode: 'ambient' });
});
// T20
test("session+store: a failed write raises failed in the snapshot and play continues", async () => {
    const f = failAfterWrites(1), t = setup(createPreferenceStore(f)); await t.session.start();
    const observed: ReturnType<typeof t.session.getSnapshot>[] = []; t.session.subscribe(() => observed.push(t.session.getSnapshot()));
    tick(t.session); expect(t.session.getSnapshot()).toMatchObject({ score: 10, storageStatus: 'saving' });
    tick(t.session); expect(observed).toHaveLength(2); expect(observed[1]).toMatchObject({ score: 20, best: 20, storageStatus: 'failed' });
    const n = f.calls.length; tick(t.session); expect(t.session.getSnapshot()).toMatchObject({ score: 30, best: 30, storageStatus: 'failed' }); expect(f.calls).toHaveLength(n);
    t.session.selectMusic('ambient'); expect(t.session.getSnapshot()).toMatchObject({ musicMode: 'ambient', storageStatus: 'failed' }); expect(f.calls).toHaveLength(n);
});
// T21
test("session+store: unavailable storage keeps Game Over, Restart, best and preferences for the page", async () => {
    const t = setup(createPreferenceStore(throwingStorage())); expect(t.session.getSnapshot().storageStatus).toBe('unavailable');
    t.session.selectMusic('ambient'); t.session.setVolume(0.35); await t.session.start(); for (let i = 0; i < 3; i++) tick(t.session);
    expect(t.session.getSnapshot().score).toBe(30); t.setPlan(s => wall({ ...pinWorld(s), lives: 1 })); tick(t.session);
    expect(t.session.getSnapshot()).toMatchObject({ phase: 'gameOver', best: 30 }); t.session.restart();
    expect(t.session.getSnapshot()).toMatchObject({ phase: 'playing', score: 0, lives: 3, best: 30, musicMode: 'ambient', volume: 0.35, storageStatus: 'unavailable' });
});
// T22
test("session+store: snapshots with broken storage equal those with working storage", async () => {
    const stores = [createPreferenceStore(fakeStorage()), createPreferenceStore(throwingStorage()), createPreferenceStore(failAfterWrites(1)), createMemoryStore()];
    const fixtures = stores.map(store => { const t = setup(store); t.setPlan((s, k) => k === 400 ? wall({ ...pinWorld(s), lives: 1 }) : k < 400 && k % 40 === 0 ? pellet(pinWorld(s)) : pinWorld(s)); return t; });
    const check = () => { const snapshots = fixtures.map(t => { const { storageStatus, ...s } = t.session.getSnapshot(); return s; }); for (const s of snapshots) expect(s).toEqual(snapshots[0]); };
    check(); for (const t of fixtures) await t.session.start(); check();
    const step = () => { const events = fixtures.map(t => tick(t.session)); for (const e of events) expect(e).toEqual(events[0]); check(); };
    for (let k = 0; k < 420; k++) { step(); if (k === 9) { fixtures.forEach(t => t.session.selectMusic('ambient')); check(); } if (k === 19) { fixtures.forEach(t => t.session.setVolume(0.35)); check(); } }
    expect(fixtures[0].session.getSnapshot().phase).toBe('gameOver'); fixtures.forEach(t => t.session.restart()); check();
    for (let k = 0; k < 60; k++) step();
    expect(fixtures.map(t => t.session.getSnapshot().storageStatus)).toEqual(['saving', 'unavailable', 'failed', 'unavailable']);
});
// T23
test("session+store: a session without a store is page-only and unavailable", async () => {
    const f = fakeStorage(); vi.stubGlobal('localStorage', f); const t = setup(); expect(t.session.getSnapshot().storageStatus).toBe('unavailable');
    t.session.selectMusic('ambient'); t.session.setVolume(0.35); await t.session.start(); for (let k = 0; k < 10; k++) tick(t.session);
    expect(f.calls).toEqual([]);
});
