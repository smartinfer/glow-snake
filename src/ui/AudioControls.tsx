import { useId } from 'react';
import { MUSIC_MODES, type MusicMode } from '../audio/port';
export const MUSIC_PREVIEW_TEXT = 'Music preview — soundtrack not connected yet';
export function AudioControls(props: {
    mode: MusicMode;
    volume: number;
    available: boolean;
    onMode(m: MusicMode): void;
    onVolume(v: number): void;
}) {
    const id = useId(), labels = ['Arcade', 'Ambient', 'Retro 8-bit'];
    return <div className="audio-controls"><fieldset><legend>Music</legend>{MUSIC_MODES.map((m, i) => <label key={m}><input type="radio" name={id} value={m} checked={props.mode === m} onChange={() => props.onMode(m)}/>{labels[i]}</label>)}</fieldset><label className="volume">Volume <input type="range" min="0" max="100" step="5" value={Math.round(props.volume * 100)} onChange={e => props.onVolume(Number(e.target.value) / 100)}/></label><span>{Math.round(props.volume * 100)}%</span><small>{MUSIC_PREVIEW_TEXT}</small></div>;
}
