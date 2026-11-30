import { DEFAULT_PREFS, PREFS_KEY, serializePrefs } from './prefs';
import { createPreferenceStore, createMemoryStore, getBrowserStorage, PROBE_KEY, PROBE_VALUE } from './store';
import { fakeStorage, failAfterWrites, throwingStorage } from './fakeStorage';
import type { MusicMode } from '../audio/port';
const restored = { bestScore: 120, musicMode: 'retro8bit' as const, volume: 0.35 };
beforeEach(() => localStorage.clear());
// T08
test("store: a working storage is probed, loaded and reports saving", () => {
    const f = fakeStorage({ initial: { [PREFS_KEY]: serializePrefs(restored) } }), s = createPreferenceStore(f);
    expect(PROBE_VALUE).toBe('1');
    expect(f.calls).toEqual([{ op: 'setItem', key: PROBE_KEY, value: '1' }, { op: 'getItem', key: PROBE_KEY }, { op: 'removeItem', key: PROBE_KEY }, { op: 'getItem', key: PREFS_KEY }]);
    expect(s.status()).toBe('saving'); expect(s.load()).toEqual(restored); expect(f.data.has(PROBE_KEY)).toBe(false);
    const p = s.load(); p.bestScore = 9; expect(s.load()).toEqual(restored); expect(f.calls).toHaveLength(4);
    const corrupt = fakeStorage({ initial: { [PREFS_KEY]: '{' } }), c = createPreferenceStore(corrupt);
    expect(c.status()).toBe('saving'); expect(c.load()).toEqual(DEFAULT_PREFS); expect(corrupt.data.get(PREFS_KEY)).toBe('{');
});
// T09
test("store: save writes the versioned key and round-trips through jsdom localStorage", () => {
    const s = createPreferenceStore(window.localStorage); expect(s.save(restored)).toEqual({ ok: true });
    expect(localStorage.getItem('glow-snake-arcade/v1')).toBe(serializePrefs(restored)); expect(localStorage.length).toBe(1);
    const reopened = createPreferenceStore(window.localStorage); expect(reopened.load()).toEqual(restored); expect(reopened.status()).toBe('saving');
});
// T10
test("store: null or undefined storage is unavailable from start-up", () => {
    for (const f of [null, undefined]) { const s = createPreferenceStore(f); expect(s.status()).toBe('unavailable'); expect(s.load()).toEqual(DEFAULT_PREFS); expect(s.save(restored)).toEqual({ ok: false }); expect(s.load()).toEqual(restored); }
});
// T11
test("store: a probe or initial read that fails makes the store unavailable", () => {
    let removes = 0;
    const initial = { [PREFS_KEY]: serializePrefs(restored) };
    const fakes = [fakeStorage({ initial, fail: (op, key) => op === 'setItem' && key === PROBE_KEY }), fakeStorage({ initial, probeMismatch: true }), fakeStorage({ initial, fail: (op, key) => op === 'removeItem' && key === PROBE_KEY && removes++ === 0 }), fakeStorage({ initial, fail: (op, key) => op === 'getItem' && key === PREFS_KEY }), fakeStorage({ initial, fail: (op, key) => op === 'getItem' && key === PROBE_KEY }), throwingStorage()];
    for (const f of fakes) {
        const s = createPreferenceStore(f); expect(s.status()).toBe('unavailable'); expect(s.load()).toEqual(DEFAULT_PREFS);
        expect(f.calls.filter(c => c.op === 'setItem' && c.key === PREFS_KEY)).toEqual([]);
        expect(f.data.has(PROBE_KEY)).toBe(false);
        const n = f.calls.length; expect(s.save(restored)).toEqual({ ok: false }); expect(s.load()).toEqual(restored); expect(f.calls).toHaveLength(n);
    }
});
// T12
test("store: a later write that throws demotes to failed for the rest of the page", () => {
    const f = failAfterWrites(2), s = createPreferenceStore(f);
    for (const bestScore of [1, 2]) { expect(s.save({ ...restored, bestScore })).toEqual({ ok: true }); expect(s.status()).toBe('saving'); }
    expect(s.save({ ...restored, bestScore: 3 })).toEqual({ ok: false }); expect(s.status()).toBe('failed'); expect(s.load()).toEqual({ ...restored, bestScore: 3 });
    const n = f.calls.length; expect(s.save({ ...restored, bestScore: 4 })).toEqual({ ok: false }); expect(f.calls).toHaveLength(n); expect(s.status()).toBe('failed'); expect(s.load().bestScore).toBe(4); expect(f.data.get(PREFS_KEY)).toBe(serializePrefs({ ...restored, bestScore: 2 }));
});
// T13
test("store: the memory store keeps values for the page and never claims saving", () => {
    const s = createMemoryStore(); expect(s.status()).toBe('unavailable'); expect(s.load()).toEqual(DEFAULT_PREFS);
    const failed = createMemoryStore(restored, 'failed'); expect(failed.status()).toBe('failed'); expect(failed.load()).toEqual(restored);
    for (const store of [s, failed]) { expect(store.save({ ...restored, bestScore: 5 })).toEqual({ ok: false }); const p = store.load(); expect(p.bestScore).toBe(5); p.bestScore = 99; expect(store.load().bestScore).toBe(5); }
    expect(failed.status()).toBe('failed'); expect(s.status()).toBe('unavailable');
    expect(createMemoryStore({ bestScore: -5, musicMode: 'x' as MusicMode, volume: 9 }).load()).toEqual(DEFAULT_PREFS);
});
// T14
test("store: only getItem, setItem and removeItem on the two known keys are ever called", () => {
    const fakes = [fakeStorage(), fakeStorage({ initial: { [PREFS_KEY]: serializePrefs(restored) } }), throwingStorage(), failAfterWrites(2), fakeStorage({ probeMismatch: true }), ...(['getItem', 'setItem', 'removeItem'] as const).flatMap(target => [PROBE_KEY, PREFS_KEY].map(key => fakeStorage({ fail: (op, k) => op === target && key === k })))];
    for (const f of fakes) { const s = createPreferenceStore(f); for (let i = 0; i < 24; i++) { s.save({ ...restored, bestScore: i }); s.load(); s.status(); } for (const c of f.calls) { expect(['getItem', 'setItem', 'removeItem']).toContain(c.op); expect([PREFS_KEY, PROBE_KEY]).toContain(c.key); } }
});
// T15
test("store: getBrowserStorage returns localStorage, or null when absent or when access throws", () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!;
    try {
        expect(getBrowserStorage()).toBe(globalThis.localStorage);
        vi.stubGlobal('localStorage', undefined); expect(getBrowserStorage()).toBeNull(); vi.unstubAllGlobals();
        Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } });
        expect(getBrowserStorage()).toBeNull();
    } finally { vi.unstubAllGlobals(); Object.defineProperty(globalThis, 'localStorage', descriptor); }
});
