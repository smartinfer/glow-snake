import type { HudSnapshot } from '../app/session';
import type { MusicMode } from '../audio/port';
import { AudioControls } from './AudioControls';
export function Hud({ snapshot: s, onMode, onVolume, onCredits }: {
    snapshot: HudSnapshot;
    onMode(m: MusicMode): void;
    onVolume(v: number): void;
    onCredits(): void;
}) {
    return <header className="hud panel"><h1 className="brand">Glow Snake Arcade</h1><div className="scores"><span data-hud="score">Score: {s.score}</span><span data-hud="lives">Lives: {s.lives}</span><span data-hud="best">Best: {s.best}{s.newBest && ' (new!)'}</span>{s.protectedFor > 0 && <span data-hud="shield">Shielded {s.protectedFor.toFixed(1)}s</span>}</div><details className="sound" open><summary>Sound</summary><AudioControls mode={s.musicMode} volume={s.volume} available={s.audioAvailable} onMode={onMode} onVolume={onVolume}/></details><button onClick={onCredits}>Credits &amp; licences</button></header>;
}
