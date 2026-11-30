import { loopBeats, midiToFreq, type Track } from './tracks';
export const TICK_MS = 25;
export const LOOKAHEAD_S = 0.1;
export const MAX_WINDOW_LOOPS = 16;
export type NoteEvent = { beat: number; voice: string; freq: number; durBeats: number; gain: number };
export type TimedNote = NoteEvent & { time: number; duration: number };
export type Cursor = { origin: number; beat: number };
export function notesInWindow(track: Track, fromBeat: number, toBeat: number): NoteEvent[] {
    const result: NoteEvent[] = [];
    try {
        const length = loopBeats(track);
        if (!Number.isFinite(fromBeat) || !Number.isFinite(toBeat) || toBeat <= fromBeat || toBeat - fromBeat > MAX_WINDOW_LOOPS * length) return [];
        for (let k = Math.floor(fromBeat / length); k < Math.ceil(toBeat / length); k++) {
            for (const n of track.notes) {
                const beat = n.step / 4 + k * length;
                if (beat >= fromBeat && beat < toBeat) result.push({ beat, voice: n.voice, freq: n.midi === null ? 0 : midiToFreq(n.midi), durBeats: n.len / 4, gain: n.vel });
            }
        }
    } catch { return []; }
    return result;
}
export function planTick(track: Track, cursor: Cursor, now: number, lookahead = LOOKAHEAD_S): { notes: TimedNote[]; cursor: Cursor } {
    if (![cursor.origin, cursor.beat, now, lookahead, track.bpm].every(Number.isFinite)) return { notes: [], cursor };
    const spb = 60 / track.bpm, from = Math.max(cursor.beat, (now - cursor.origin) / spb), to = (now + lookahead - cursor.origin) / spb;
    return { notes: notesInWindow(track, from, to).map(n => ({ ...n, time: cursor.origin + n.beat * spb, duration: n.durBeats * spb })), cursor: { origin: cursor.origin, beat: Math.max(from, to) } };
}
