import { useEffect, useRef, useState } from 'react';
import { createSession, type Session } from './app/session';
import { createWebAudio } from './sound/webAudio';
import { createRenderer as realRenderer, type RendererFactory } from './render/renderer';
import type { FrameSource } from './loop/loop';
import { useSession } from './ui/useSession';
import { GameCanvas } from './ui/GameCanvas';
import { Hud } from './ui/Hud';
import { StartOverlay } from './ui/StartOverlay';
import { GameOverDialog } from './ui/GameOverDialog';
import { CreditsDialog } from './ui/CreditsDialog';
import { StorageNotice } from './ui/StorageNotice';
import './ui/styles.css';
import { createPreferenceStore, getBrowserStorage } from './storage/store';
export function App(props: {
    session?: Session;
    createRenderer?: RendererFactory;
    frameSource?: FrameSource;
} = {}) {
    const [session] = useState(() => props.session ?? createSession({ store: createPreferenceStore(getBrowserStorage()), audio: createWebAudio(window), seed: (Math.random() * 2 ** 32) >>> 0 }));
    const [frames] = useState<FrameSource>(() => props.frameSource ?? { raf: cb => typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(cb) : 0, cancel: id => { if (typeof window.cancelAnimationFrame === 'function')
            window.cancelAnimationFrame(id); } });
    const [reducedMotion] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [creditsOpen, setCreditsOpen] = useState(false), canvasRef = useRef<HTMLCanvasElement>(null), opener = useRef<HTMLElement | null>(null);
    const snapshot = useSession(session), modal = creditsOpen || snapshot.phase !== 'playing';
    useEffect(() => { document.title = 'Glow Snake Arcade'; }, []);
    const previousPhase = useRef(snapshot.phase);
    useEffect(() => {
        if (previousPhase.current !== snapshot.phase && snapshot.phase === 'playing' && !creditsOpen)
            canvasRef.current?.focus();
        previousPhase.current = snapshot.phase;
    }, [snapshot.phase, creditsOpen]);
    useEffect(() => { const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !modal)
        canvasRef.current?.focus(); }; window.addEventListener('keydown', escape); return () => window.removeEventListener('keydown', escape); }, [modal]);
    const onCredits = () => { opener.current = document.activeElement as HTMLElement; setCreditsOpen(true); };
    const closeCredits = () => { setCreditsOpen(false); };
    const wasCreditsOpen = useRef(false);
    useEffect(() => { if (wasCreditsOpen.current && !creditsOpen)
        (opener.current?.isConnected ? opener.current : canvasRef.current)?.focus(); wasCreditsOpen.current = creditsOpen; }, [creditsOpen]);
    const controls = { onMode: session.selectMusic, onVolume: session.setVolume, onCredits };
    return <div className="app"><div className="app-main" inert={modal} aria-hidden={modal ? 'true' : undefined}><Hud snapshot={snapshot} {...controls}/><StorageNotice status={snapshot.storageStatus}/><GameCanvas session={session} createRenderer={props.createRenderer ?? realRenderer} frameSource={frames} reducedMotion={reducedMotion} paused={creditsOpen} canvasRef={canvasRef}/></div><div id="announcer" role="status" aria-live="polite" className="sr-only">{snapshot.announcement}</div>{snapshot.phase === 'ready' && <div aria-hidden={creditsOpen ? 'true' : undefined} inert={creditsOpen}><StartOverlay best={snapshot.best} snapshot={snapshot} {...controls} onPlay={async () => { await session.start(); canvasRef.current?.focus(); }}/></div>}{snapshot.phase === 'gameOver' && <GameOverDialog score={snapshot.score} best={snapshot.best} newBest={snapshot.newBest} onRestart={() => { session.restart(); canvasRef.current?.focus(); }}/>}{creditsOpen && <CreditsDialog onClose={closeCredits}/>}</div>;
}
