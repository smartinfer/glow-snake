import { useId, useRef, useState } from 'react';
import type { HudSnapshot } from '../app/session';
import type { MusicMode } from '../audio/port';
import { AudioControls } from './AudioControls';
import { useDialogFocus } from './useDialogFocus';
export function StartOverlay(props: {
    best: number;
    snapshot: HudSnapshot;
    onPlay(): Promise<void>;
    onMode(m: MusicMode): void;
    onVolume(v: number): void;
    onCredits(): void;
}) {
    const root = useRef<HTMLDivElement>(null), play = useRef<HTMLButtonElement>(null), pending = useRef(false), [starting, setStarting] = useState(false), id = useId();
    useDialogFocus(root, { initialFocus: play });
    const begin = async () => { if (pending.current)
        return; pending.current = true; setStarting(true); try {
        await props.onPlay();
    }
    finally {
        pending.current = false;
        setStarting(false);
    } };
    return <div ref={root} role="dialog" aria-modal="true" aria-labelledby={id} className="overlay panel"><h2 id={id} className="brand">Glow Snake Arcade</h2><ul className="instructions"><li>Steer with your mouse, or arrow keys / WASD</li><li>Eat glowing food: +10 points and a longer snake</li><li>Every 30 points earns an extra life</li></ul><p>{props.best === 0 ? 'Best: — (no best score yet)' : `Best: ${props.best}`}</p><AudioControls mode={props.snapshot.musicMode} volume={props.snapshot.volume} available={props.snapshot.audioAvailable} onMode={props.onMode} onVolume={props.onVolume}/><div className="actions"><button onClick={props.onCredits}>Credits &amp; licences</button><button className="primary" ref={play} onClick={begin} aria-disabled={starting}>{starting ? 'Starting…' : 'Play'}</button></div></div>;
}
