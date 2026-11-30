import type { SfxKind } from '../audio/port';
import type { Wave } from './tracks';
export type SfxNote = { at: number; dur: number; wave: Wave; from: number; to: number; gain: number };
export const SFX: Readonly<Record<SfxKind, readonly SfxNote[]>> = {
    eat: [{ at: 0, dur: 0.12, wave: 'sine', from: 600, to: 1000, gain: 0.2 }],
    lifeLost: [{ at: 0, dur: 0.3, wave: 'triangle', from: 180, to: 60, gain: 0.22 }],
    extraLife: [523, 659, 784].map((f, i) => ({ at: i * 0.12, dur: 0.18, wave: 'sine', from: f, to: f, gain: 0.2 })),
    respawn: [880, 1175].map((f, i) => ({ at: i * 0.1, dur: 0.15, wave: 'triangle', from: f, to: f, gain: 0.15 })),
    gameOver: [392, 330, 262].map((f, i) => ({ at: i * 0.2, dur: 0.25, wave: 'triangle', from: f, to: f, gain: 0.2 })),
};
