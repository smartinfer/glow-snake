import { MUSIC_MODES, type MusicMode } from '../audio/port';

export const PREFS_KEY = 'glow-snake-arcade/v1';
export type Prefs = { bestScore: number; musicMode: MusicMode; volume: number };
export const DEFAULT_PREFS: Readonly<Prefs> = Object.freeze({ bestScore: 0, musicMode: 'arcade', volume: 0.6 });

export function normalizePrefs(value: unknown): Prefs {
    try {
        if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ...DEFAULT_PREFS };
        const own = (key: keyof Prefs): unknown => {
            const descriptor = Object.getOwnPropertyDescriptor(value, key);
            return descriptor && 'value' in descriptor ? descriptor.value : undefined;
        };
        const bestScore = own('bestScore'), musicMode = own('musicMode'), volume = own('volume');
        return {
            bestScore: typeof bestScore === 'number' && Number.isSafeInteger(bestScore) && bestScore >= 0 ? bestScore : DEFAULT_PREFS.bestScore,
            musicMode: typeof musicMode === 'string' && MUSIC_MODES.includes(musicMode as MusicMode) ? musicMode as MusicMode : DEFAULT_PREFS.musicMode,
            volume: typeof volume === 'number' && Number.isFinite(volume) && volume >= 0 && volume <= 1 ? volume : DEFAULT_PREFS.volume,
        };
    } catch { return { ...DEFAULT_PREFS }; }
}

export function parsePrefs(raw: string | null): Prefs {
    try { return raw === null ? { ...DEFAULT_PREFS } : normalizePrefs(JSON.parse(raw)); }
    catch { return { ...DEFAULT_PREFS }; }
}

export function serializePrefs(p: Prefs): string {
    return JSON.stringify({ bestScore: p.bestScore, musicMode: p.musicMode, volume: p.volume });
}
