import type { MusicMode } from '../audio/port';
export type Wave = 'square' | 'sawtooth' | 'triangle' | 'sine' | 'noise';
export type Voice = { id: string; wave: Wave; gain: number; attack: number; decay: number; sustain: number; release: number };
export type PatternNote = { step: number; voice: string; midi: number | null; len: number; vel: number };
export type Track = { id: string; title: string; style: string; mode: MusicMode; bpm: number; bars: number; key: number; voices: readonly Voice[]; notes: readonly PatternNote[] };
export const STEPS_PER_BAR = 16;
export const STEPS_PER_BEAT = 4;
export function midiToFreq(midi: number): number { return 440 * 2 ** ((midi - 69) / 12); }
export function loopBeats(track: Track): number { return track.bars * STEPS_PER_BAR / STEPS_PER_BEAT; }
function voice(id: string, wave: Wave, gain: number, pad = false): Voice {
    return { id, wave, gain, attack: pad ? 0.18 : 0.008, decay: pad ? 0.4 : 0.08, sustain: pad ? 0.65 : 0.35, release: pad ? 0.8 : 0.09 };
}
// Eight-bar phrases: pentatonic arcade melody, sustained ambient harmony,
// and a broken-chord pulse melody with a distinct descending turnaround.
function compose(mode: MusicMode): PatternNote[] {
    const notes: PatternNote[] = [], roots = [48, 53, 55, 48, 57, 53, 55, 48];
    for (let bar = 0; bar < 8; bar++) {
        const base = bar * 16;
        if (mode === 'ambient') {
            for (let j = 0; j < 4; j++) notes.push({ step: base + j * 4, voice: j % 2 ? 'upper' : 'pad', midi: roots[bar] + [12, 19, 24, 19][j], len: 16, vel: 0.55 });
        } else {
            const melody = mode === 'arcade' ? [72, 76, 79, 81, 79, 76, 74, 72] : [72, 76, 79, 84, 83, 79, 76, 72];
            for (let j = 0; j < 8; j++) notes.push({ step: base + j * 2, voice: 'lead', midi: melody[(j + (bar % 2) * 2) % 8], len: 1, vel: 0.65 });
            for (let j = 0; j < 4; j++) notes.push({ step: base + j * 4, voice: 'bass', midi: roots[bar], len: 3, vel: 0.65 });
            for (let j = mode === 'arcade' ? 2 : 4; j < 16; j += mode === 'arcade' ? 4 : 8) notes.push({ step: base + j, voice: 'drum', midi: null, len: 1, vel: 0.35 });
        }
    }
    return notes.sort((a, b) => a.step - b.step);
}
export const TRACKS: Readonly<Record<MusicMode, Track>> = {
    arcade: { id: 'neon-run', title: 'Neon Run', style: 'Energetic arcade', mode: 'arcade', bpm: 140, bars: 8, key: 0, voices: [voice('lead', 'square', 0.12), voice('bass', 'sawtooth', 0.1), voice('drum', 'noise', 0.07)], notes: compose('arcade') },
    ambient: { id: 'starlight-drift', title: 'Starlight Drift', style: 'Relaxing ambient', mode: 'ambient', bpm: 72, bars: 8, key: 0, voices: [voice('pad', 'sine', 0.16, true), voice('upper', 'triangle', 0.12, true)], notes: compose('ambient') },
    retro8bit: { id: 'pixel-orbit', title: 'Pixel Orbit', style: 'Retro 8-bit', mode: 'retro8bit', bpm: 150, bars: 8, key: 0, voices: [voice('lead', 'square', 0.12), voice('bass', 'triangle', 0.15), voice('drum', 'noise', 0.08)], notes: compose('retro8bit') },
};
