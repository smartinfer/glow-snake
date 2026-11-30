export type MusicMode = 'arcade' | 'ambient' | 'retro8bit';
export const MUSIC_MODES: readonly MusicMode[] = ['arcade', 'ambient', 'retro8bit'];
export type SfxKind = 'eat' | 'lifeLost' | 'extraLife' | 'respawn' | 'gameOver';
export interface AudioPort {
    unlock(): Promise<boolean>;
    setMusic(mode: MusicMode): void;
    setVolume(v: number): void;
    playSfx(kind: SfxKind): void;
    available(): boolean;
    outputLevel(): number;
}
export type AudioCall = {
    op: 'unlock';
} | {
    op: 'setMusic';
    mode: MusicMode;
} | {
    op: 'setVolume';
    volume: number;
} | {
    op: 'playSfx';
    kind: SfxKind;
};
export type NullAudio = AudioPort & {
    readonly calls: AudioCall[];
};
export function createNullAudio(): NullAudio {
    const calls: AudioCall[] = [];
    return { calls, unlock: async () => { calls.push({ op: 'unlock' }); return false; }, setMusic: mode => { calls.push({ op: 'setMusic', mode }); }, setVolume: volume => { calls.push({ op: 'setVolume', volume }); }, playSfx: kind => { calls.push({ op: 'playSfx', kind }); }, available: () => false, outputLevel: () => 0 };
}
