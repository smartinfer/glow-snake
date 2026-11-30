import type { MusicMode } from '../audio/port';
export type MusicNotice = { track: string; mode: MusicMode; style: string; author: string; license: 'CC0-1.0'; text: string };
export const MUSIC_AUTHOR = 'Original composition for Glow Snake Arcade, generated in your browser';
export const MUSIC_NOTICES: readonly MusicNotice[] = [
    { track: 'Neon Run', mode: 'arcade', style: 'Energetic arcade', author: MUSIC_AUTHOR, license: 'CC0-1.0', text: 'Neon Run (Energetic arcade). Original composition for Glow Snake Arcade, generated in your browser. Licence: CC0 1.0 Universal (CC0-1.0) public domain dedication; free to use, share and adapt, no attribution required.' },
    { track: 'Starlight Drift', mode: 'ambient', style: 'Relaxing ambient', author: MUSIC_AUTHOR, license: 'CC0-1.0', text: 'Starlight Drift (Relaxing ambient). Original composition for Glow Snake Arcade, generated in your browser. Licence: CC0 1.0 Universal (CC0-1.0) public domain dedication; free to use, share and adapt, no attribution required.' },
    { track: 'Pixel Orbit', mode: 'retro8bit', style: 'Retro 8-bit', author: MUSIC_AUTHOR, license: 'CC0-1.0', text: 'Pixel Orbit (Retro 8-bit). Original composition for Glow Snake Arcade, generated in your browser. Licence: CC0 1.0 Universal (CC0-1.0) public domain dedication; free to use, share and adapt, no attribution required.' },
];
