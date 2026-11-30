import { MUSIC_MODES } from '../audio/port';
import { TRACKS, midiToFreq, loopBeats } from './tracks';
import { MUSIC_NOTICES, MUSIC_AUTHOR } from './notices';
// T01
test("tracks: exactly three supplied tracks, one per music mode, with frozen titles, styles and tempos", () => {
    expect(Object.keys(TRACKS).sort()).toEqual([...MUSIC_MODES].sort());
    const metadata = [['neon-run', 'Neon Run', 'Energetic arcade', 140], ['starlight-drift', 'Starlight Drift', 'Relaxing ambient', 72], ['pixel-orbit', 'Pixel Orbit', 'Retro 8-bit', 150]];
    MUSIC_MODES.forEach((m, i) => { const t = TRACKS[m]; expect([t.id, t.title, t.style, t.bpm]).toEqual(metadata[i]); expect(t.mode).toBe(m); expect(t.bars).toBe(8); expect(loopBeats(t)).toBe(32); });
    expect(new Set(Object.values(TRACKS).map(t => t.bpm)).size).toBe(3);
    expect(midiToFreq(69)).toBe(440);
    expect(midiToFreq(60)).toBeCloseTo(261.6255653005986, 9);
});
// T02
test("tracks: every bar of every track has notes, a downbeat and variation, and every voice is declared and used", () => {
    for (const t of Object.values(TRACKS)) {
        expect(t.notes.length).toBeGreaterThanOrEqual(32);
        expect(t.notes.length).toBeLessThanOrEqual(512);
        expect(t.notes[0].step).toBe(0);
        expect(t.notes.map(n => n.step)).toEqual(t.notes.map(n => n.step).sort((a, b) => a - b));
        const bars = Array.from({ length: 8 }, (_, b) => t.notes.filter(n => Math.floor(n.step / 16) === b).map(n => [n.step % 16, n.voice, n.midi, n.len, n.vel]));
        bars.forEach(b => expect(b.length).toBeGreaterThan(0));
        expect(new Set(bars.map(b => JSON.stringify(b))).size).toBeGreaterThan(1);
        expect(new Set(t.notes.map(n => n.voice))).toEqual(new Set(t.voices.map(v => v.id)));
        for (const n of t.notes) {
            expect(Number.isInteger(n.step)).toBe(true);
            expect(n.step).toBeGreaterThanOrEqual(0);
            expect(n.step).toBeLessThan(128);
            expect(Number.isInteger(n.len)).toBe(true);
            expect(n.len).toBeGreaterThanOrEqual(1);
            expect(n.len).toBeLessThanOrEqual(32);
            expect(n.vel).toBeGreaterThan(0);
            expect(n.vel).toBeLessThanOrEqual(1);
            expect(n.midi === null).toBe(t.voices.find(v => v.id === n.voice)!.wave === 'noise');
        }
    }
    expect(new Set(Object.values(TRACKS).map(t => JSON.stringify(t.notes))).size).toBe(3);
});
// T03
test("tracks: pitched notes stay in the track's major key and a gentle child-friendly range", () => {
    for (const t of Object.values(TRACKS)) {
        expect(Number.isInteger(t.key)).toBe(true);
        expect(t.key).toBeGreaterThanOrEqual(0);
        expect(t.key).toBeLessThanOrEqual(11);
        for (const v of t.voices) {
            for (const [value, lo, hi] of [[v.gain, Number.MIN_VALUE, .5], [v.attack, .002, 2], [v.decay, 0, 2], [v.sustain, 0, 1], [v.release, .01, 3]]) {
                expect(value).toBeGreaterThanOrEqual(lo);
                expect(value).toBeLessThanOrEqual(hi);
            }
            if (t.mode === 'ambient')
                expect(v.attack).toBeGreaterThanOrEqual(.05);
        }
        for (const n of t.notes) {
            const v = t.voices.find(v => v.id === n.voice)!;
            expect(n.vel * v.gain).toBeLessThanOrEqual(.5);
            if (n.midi !== null) {
                expect(Number.isInteger(n.midi)).toBe(true);
                expect(n.midi).toBeGreaterThanOrEqual(36);
                expect(n.midi).toBeLessThanOrEqual(96);
                expect(t.mode === 'arcade' && v.wave === 'square' ? [0, 2, 4, 7, 9] : [0, 2, 4, 5, 7, 9, 11]).toContain((n.midi - t.key + 12) % 12);
            }
        }
    }
});
// T04
test("tracks: each style uses its frozen voice palette", () => { MUSIC_MODES.forEach((m, i) => expect(new Set(TRACKS[m].voices.map(v => v.wave))).toEqual(new Set([['square', 'sawtooth', 'noise'], ['sine', 'triangle'], ['square', 'triangle', 'noise']][i]))); });
// T05
test("notices: every track has exactly one CC0-1.0 notice with its title, style and the frozen ASCII text", () => {
    expect(MUSIC_AUTHOR).toBe('Original composition for Glow Snake Arcade, generated in your browser');
    expect(MUSIC_NOTICES).toEqual(MUSIC_MODES.map(mode => { const t = TRACKS[mode]; return { track: t.title, mode, style: t.style, author: MUSIC_AUTHOR, license: 'CC0-1.0', text: `${t.title} (${t.style}). Original composition for Glow Snake Arcade, generated in your browser. Licence: CC0 1.0 Universal (CC0-1.0) public domain dedication; free to use, share and adapt, no attribution required.` }; }));
    MUSIC_NOTICES.forEach(n => { expect(n.text).toMatch(/^[\x20-\x7e]+$/); expect(n.text).toContain('CC0 1.0'); expect(n.text).toContain('generated in your browser'); });
});
