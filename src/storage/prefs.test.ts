import { DEFAULT_PREFS, PREFS_KEY, normalizePrefs, parsePrefs, serializePrefs } from './prefs';
import { MUSIC_MODES } from '../audio/port';
import { DEFAULT_MUSIC_MODE, DEFAULT_VOLUME } from '../app/session';
// T01
test("prefs: parsePrefs returns defaults for null, empty and non-JSON input", () => {
    expect(DEFAULT_PREFS).toEqual({ bestScore: 0, musicMode: DEFAULT_MUSIC_MODE, volume: DEFAULT_VOLUME });
    for (const raw of [null, '', 'garbage', '{', 'undefined']) {
        expect(parsePrefs(raw)).toEqual({ bestScore: 0, musicMode: 'arcade', volume: 0.6 });
        expect(parsePrefs(raw)).not.toBe(DEFAULT_PREFS);
        expect(parsePrefs(raw)).not.toBe(parsePrefs(raw));
    }
});
// T02
test("prefs: parsePrefs returns defaults for JSON that is not a plain object", () => {
    for (const raw of ['null', '42', '"arcade"', '[120,"ambient",0.5]', 'true']) expect(parsePrefs(raw)).toEqual(DEFAULT_PREFS);
});
// T03
test("prefs: parsePrefs replaces each invalid field independently", () => {
    const base = { bestScore: 120, musicMode: 'ambient', volume: 0.35 };
    const invalid = { bestScore: ['-1', '1.5', '"40"', 'null', '1e400', '9007199254740992'], musicMode: ['"local-file"', '"ARCADE"', '3', 'null'], volume: ['-0.01', '1.01', '"0.5"', 'null', '1e400'] };
    for (const field of Object.keys(invalid) as (keyof typeof invalid)[]) for (const value of invalid[field]) {
        const raw = '{' + Object.entries(base).map(([k, v]) => JSON.stringify(k) + ':' + (k === field ? value : JSON.stringify(v))).join(',') + '}';
        expect(parsePrefs(raw)).toEqual({ ...base, [field]: DEFAULT_PREFS[field] });
    }
});
// T04
test("prefs: parsePrefs keeps valid fields and ignores unknown ones", () => {
    expect(parsePrefs('{"bestScore":120,"musicMode":"retro8bit","volume":0.35,"v":2,"extra":{}}')).toEqual({ bestScore: 120, musicMode: 'retro8bit', volume: 0.35 });
    for (const bestScore of [0, Number.MAX_SAFE_INTEGER]) for (const volume of [0, 1]) for (const musicMode of MUSIC_MODES) {
        const p = { bestScore, volume, musicMode }; expect(parsePrefs(JSON.stringify(p))).toEqual(p);
    }
});
// T05
test("prefs: serializePrefs round-trips every valid Prefs", () => {
    expect(PREFS_KEY).toBe('glow-snake-arcade/v1');
    expect(serializePrefs({ bestScore: 30, musicMode: 'ambient', volume: 0.35 })).toBe('{"bestScore":30,"musicMode":"ambient","volume":0.35}');
    for (const bestScore of [0, 30, 999999]) for (const musicMode of MUSIC_MODES) for (const volume of [0, 0.05, 0.35, 0.6, 1]) {
        const p = { bestScore, musicMode, volume }; expect(parsePrefs(serializePrefs(p))).toEqual(p);
    }
});
// T06
test("prefs: parsePrefs never throws on hostile input", () => {
    let x = 2026; const next = () => x = (x * 1664525 + 1013904223) >>> 0;
    const fragments = ['{', '}', '"bestScore":', '120', '-1', '1e400', '"ambient"', 'null', '[', ','];
    for (let i = 0; i < 2000; i++) {
        let raw = ''; const size = next() % 30;
        for (let j = 0; j < size; j++) raw += next() % 2 ? fragments[next() % fragments.length] : String.fromCharCode(next() % 128);
        const p = parsePrefs(raw);
        expect(Number.isSafeInteger(p.bestScore) && p.bestScore >= 0).toBe(true);
        expect(MUSIC_MODES).toContain(p.musicMode);
        expect(Number.isFinite(p.volume) && p.volume >= 0 && p.volume <= 1).toBe(true);
    }
});
// T07
test("prefs: normalizePrefs applies the same field rules to values", () => {
    for (const value of [undefined, null, 7, []]) expect(normalizePrefs(value)).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs({ bestScore: 5 })).toEqual({ bestScore: 5, musicMode: 'arcade', volume: 0.6 });
    const getter = vi.fn(() => { throw new Error('getter'); });
    expect(normalizePrefs(Object.defineProperty({}, 'bestScore', { get: getter }))).toEqual(DEFAULT_PREFS);
    expect(getter).not.toHaveBeenCalled();
    expect(normalizePrefs(Object.create({ bestScore: 10, musicMode: 'ambient', volume: 0 }))).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs(new Proxy({}, { getOwnPropertyDescriptor() { throw new Error('proxy'); } }))).toEqual(DEFAULT_PREFS);
    const revoked = Proxy.revocable({}, {}); revoked.revoke(); expect(normalizePrefs(revoked.proxy)).toEqual(DEFAULT_PREFS);
});
