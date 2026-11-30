import { TRACKS, loopBeats, midiToFreq, type Track } from './tracks';
import { notesInWindow, planTick, type Cursor } from './sequencer';
function refWindow(t: Track, a: number, b: number) {
    const out = [], L = loopBeats(t);
    for (let k = Math.floor(a / L) - 1; k <= Math.ceil(b / L) + 1; k++)
        for (let i = 0; i < t.notes.length; i++) {
            const n = t.notes[i], beat = n.step / 4 + k * L;
            if (a <= beat && beat < b)
                out.push({ i, beat, voice: n.voice, freq: n.midi === null ? 0 : midiToFreq(n.midi), durBeats: n.len / 4, gain: n.vel });
        }
    return out.sort((x, y) => x.beat - y.beat || x.i - y.i).map(({ i: _i, ...n }) => n);
}
function random() { let s = 2026; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
// T06
test("sequencer: notesInWindow returns exactly the pattern notes in [from, to) with loop wrap", () => { for (const t of Object.values(TRACKS)) {
    for (const [a, b] of [[0, 4], [0, 32], [31.75, 32.25], [30, 70], [-8, 1], [.25, .25 + 1e-9]])
        expect(notesInWindow(t, a, b)).toEqual(refWindow(t, a, b));
    expect(notesInWindow(t, 0, 32)).toHaveLength(t.notes.length);
    expect(notesInWindow(t, 0, .25).every(n => n.beat < .25)).toBe(true);
    expect(notesInWindow(t, 0, .25).some(n => n.beat === 0)).toBe(true);
} });
// T07
test("sequencer: adjacent windows partition a span with no duplicates or gaps", () => { const r = random(); for (let i = 0; i < 300; i++) {
    const [a, b, c] = [r() * 160 - 40, r() * 160 - 40, r() * 160 - 40].sort((a, b) => a - b);
    for (const t of Object.values(TRACKS)) {
        const whole = notesInWindow(t, a, c);
        expect([...notesInWindow(t, a, b), ...notesInWindow(t, b, c)]).toEqual(whole);
        expect(whole).toEqual(refWindow(t, a, c));
    }
} });
// T08
test("sequencer: notesInWindow is periodic in the loop length and total on bad input", () => { const r = random(); for (const t of Object.values(TRACKS)) {
    for (let i = 0; i < 50; i++) {
        const a = r() * 100 - 40, b = a + r() * 50;
        expect(notesInWindow(t, a + 32, b + 32)).toEqual(notesInWindow(t, a, b).map(n => ({ ...n, beat: n.beat + 32 })));
    }
    for (const [a, b] of [[NaN, 1], [0, NaN], [Infinity, 2], [-Infinity, 2], [0, Infinity], [2, 1], [1, 1], [0, 513]])
        expect(notesInWindow(t, a, b)).toEqual([]);
    expect(notesInWindow(t, 0, 512)).toHaveLength(16 * t.notes.length);
} });
// T09
test("sequencer: planTick schedules only [now, now + look-ahead) and skips stale beats after a stall", () => { const t = TRACKS.arcade, cursor = { origin: 2, beat: 0 }; const first = planTick(t, cursor, 2); expect(first.notes).toEqual(refWindow(t, 0, .1 * 140 / 60).map(n => ({ ...n, time: 2 + n.beat * (60 / 140), duration: n.durBeats * (60 / 140) }))); for (const lookahead of [.1, .2]) {
    const p = planTick(t, first.cursor, 12, lookahead);
    expect(p.notes.length).toBeGreaterThan(0);
    p.notes.forEach(n => { expect(n.time).toBeGreaterThanOrEqual(12 - 1e-9); expect(n.time).toBeLessThan(12 + lookahead); });
} expect(planTick(t, cursor, NaN)).toEqual({ notes: [], cursor }); });
// T10
test("sequencer: successive ticks schedule every note exactly once", () => { for (const t of Object.values(TRACKS))
    for (const irregular of [false, true]) {
        const r = random();
        let cursor: Cursor = { origin: .5, beat: 0 }, now = .5;
        const notes = [];
        for (let i = 0; i <= 400; i++) {
            const p = planTick(t, cursor, now);
            cursor = p.cursor;
            notes.push(...p.notes);
            now += irregular ? r() * .1 : .025;
        }
        expect(notes.map(n => n.beat)).toEqual(refWindow(t, 0, cursor.beat).map(n => n.beat));
        expect(new Set(notes.map(n => `${n.beat}/${n.voice}`)).size).toBe(notes.length);
    } });
