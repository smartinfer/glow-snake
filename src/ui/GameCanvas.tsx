import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Session } from '../app/session';
import type { RendererFactory } from '../render/renderer';
import { fitViewport } from '../render/viewport';
import { startLoop, type FrameSource } from '../loop/loop';
import { createInputController } from '../input/controller';
export const ARENA_FALLBACK_TEXT = 'Your browser cannot draw the game arena.';
export function GameCanvas({ session, createRenderer, frameSource, reducedMotion, paused, canvasRef }: {
    session: Session;
    createRenderer: RendererFactory;
    frameSource: FrameSource;
    reducedMotion: boolean;
    paused: boolean;
    canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
    const hostRef = useRef<HTMLDivElement>(null), pausedRef = useRef(paused), [fallback, setFallback] = useState(false);
    pausedRef.current = paused;
    useEffect(() => {
        const canvas = canvasRef.current!, host = hostRef.current!, renderer = createRenderer(canvas, { reducedMotion });
        setFallback(!renderer);
        let view = fitViewport(1, 1, 1, session.game().arena);
        const controller = createInputController(canvas, () => view);
        const measure = (w: number, h: number) => { view = fitViewport(w, h, window.devicePixelRatio || 1, session.game().arena); canvas.width = view.pixelWidth; canvas.height = view.pixelHeight; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; renderer?.resize(view); };
        const resize = () => { const r = host.getBoundingClientRect(); measure(r.width, r.height); };
        resize();
        let observer: ResizeObserver | undefined;
        if (typeof globalThis.ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(entries => { for (const e of entries)
                measure(e.contentRect.width, e.contentRect.height); });
            observer.observe(host);
        }
        else
            window.addEventListener('resize', resize);
        const stop = startLoop({ ...frameSource, onStep(dt) { if (pausedRef.current)
                return; const events = session.tick(controller.read(), dt); if (events.length)
                renderer?.onEvents(events); }, onFrame(now) { renderer?.draw(session.game(), now); } });
        return () => { stop(); controller.dispose(); observer?.disconnect(); window.removeEventListener('resize', resize); };
    }, [session, createRenderer, frameSource, reducedMotion, canvasRef]);
    return <div ref={hostRef} className="arena-host"><canvas ref={canvasRef} role="img" aria-label="Game arena" tabIndex={0} className="arena"/>{fallback && <p className="arena-fallback">{ARENA_FALLBACK_TEXT}</p>}</div>;
}
