import { createGame, start, step, restart, isProtected, type GameState, type GameEvent, type PlayerIntent, type StepResult, type Phase } from '../game';
import { MUSIC_MODES, type AudioPort, type MusicMode } from '../audio/port';
import { createMemoryStore, type PreferenceStore, type StoreStatus } from '../storage/store';
export const DEFAULT_MUSIC_MODE: MusicMode = 'arcade';
export const DEFAULT_VOLUME = 0.6;
export type SessionCore = {
    createGame: (seed: number) => GameState;
    start: (s: GameState) => GameState;
    step: (s: GameState, i: PlayerIntent, dt: number) => StepResult;
    restart: (s: GameState) => GameState;
};
export type HudSnapshot = {
    phase: Phase;
    score: number;
    lives: number;
    best: number;
    protectedFor: number;
    musicMode: MusicMode;
    volume: number;
    audioAvailable: boolean;
    announcement: string;
    newBest: boolean;
    storageStatus: StoreStatus;
};
export interface Session {
    start(): Promise<void>;
    restart(): void;
    tick(intent: PlayerIntent, dt: number): GameEvent[];
    selectMusic(m: MusicMode): void;
    setVolume(v: number): void;
    game(): GameState;
    getSnapshot(): HudSnapshot;
    subscribe(fn: () => void): () => void;
}
export function createSession({ audio, seed, core = { createGame, start, step, restart }, store = createMemoryStore() }: {
    audio: AudioPort;
    seed: number;
    core?: SessionCore;
    store?: PreferenceStore;
}): Session {
    const p = store.load();
    let game = core.createGame(seed), best = p.bestScore, bestAtGameStart = best, musicMode = p.musicMode, volume = p.volume, audioAvailable = audio.available(), announcement = '', pendingStart: Promise<void> | null = null;
    const listeners = new Set<() => void>();
    const derive = (): HudSnapshot => ({ phase: game.phase, score: game.score, lives: game.lives, best, protectedFor: isProtected(game) ? Math.ceil(game.protectedFor * 10) / 10 : 0, musicMode, volume, audioAvailable, announcement, newBest: game.score > bestAtGameStart && game.score > 0, storageStatus: store.status() });
    let snap = derive();
    const publish = () => { const next = derive(); if ((Object.keys(next) as (keyof HudSnapshot)[]).some(k => next[k] !== snap[k])) {
        snap = next;
        listeners.forEach(fn => fn());
    } };
    const persist = () => { store.save({ bestScore: best, musicMode, volume }); };
    audio.setVolume(volume);
    return {
        start() { if (pendingStart)
            return pendingStart; if (game.phase !== 'ready')
            return Promise.resolve(); pendingStart = (async () => { try {
            await audio.unlock();
        }
        catch { /* Silent adapter failure does not prevent play. */ } audioAvailable = audio.available(); game = core.start(game); bestAtGameStart = best; audio.setMusic(musicMode); announcement = 'Game started. Lives: ' + game.lives; publish(); pendingStart = null; })(); return pendingStart; },
        restart() { if (game.phase !== 'gameOver')
            return; game = core.restart(game); bestAtGameStart = best; announcement = 'New game. Lives: ' + game.lives; publish(); },
        tick(intent, dt) {
            if (game.phase !== 'playing')
                return [];
            const wasBest = derive().newBest, r = core.step(game, intent, dt);
            game = r.state;
            const parts: string[] = [];
            for (const e of r.events) {
                switch (e.type) {
                    case 'FoodEaten':
                        if (e.snakeId === 'player')
                            audio.playSfx('eat');
                        break;
                    case 'ExtraLife':
                        audio.playSfx('extraLife');
                        parts.push('Extra life! Lives: ' + e.lives);
                        break;
                    case 'LifeLost':
                        audio.playSfx('lifeLost');
                        break;
                    case 'PlayerRespawned':
                        audio.playSfx('respawn');
                        parts.push('Lost a life — shield on for 2 seconds. Lives: ' + game.lives);
                        break;
                    case 'GameOver':
                        audio.playSfx('gameOver');
                        parts.push('Game over. Final score ' + e.score);
                        break;
                }
            }
            const before = best;
            best = Math.max(best, game.score);
            if (best > before)
                persist();
            if (!wasBest && derive().newBest && bestAtGameStart > 0)
                parts.push('New best score!');
            if (parts.length)
                announcement = parts.join(' ');
            publish();
            return r.events;
        },
        selectMusic(m) { if (!MUSIC_MODES.includes(m))
            return; musicMode = m; audio.setMusic(m); persist(); publish(); },
        setVolume(v) { if (!Number.isFinite(v))
            return; volume = Math.min(1, Math.max(0, v)); audio.setVolume(volume); persist(); publish(); },
        game: () => game, getSnapshot: () => snap, subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    };
}
