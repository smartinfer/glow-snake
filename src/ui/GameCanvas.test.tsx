import { createRef, StrictMode } from 'react';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { GameCanvas, ARENA_FALLBACK_TEXT } from './GameCanvas';
import { createSession } from '../app/session';
import { createNullAudio } from '../audio/port';
import { fakeFrames, recordingRenderer, scriptedCore, pinWorld, pellet } from '../testkit';
import { fitViewport } from '../render/viewport';
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function setup() { const core = scriptedCore((s, k) => k === 1 ? pellet(pinWorld(s)) : pinWorld(s)), session = createSession({ core, audio: createNullAudio(), seed: 2026 }), frames = fakeFrames(), r = recordingRenderer(), canvasRef = createRef<HTMLCanvasElement>(); return { core, session, frames, r, props: { session, frameSource: frames, createRenderer: r.factory, canvasRef, reducedMotion: false, paused: false } }; }
// T41
test("GameCanvas: sizes the canvas to the host and follows window resize", async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    let width = 1440, height = 900;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ width, height, left: 0, top: 0 } as DOMRect));
    const t = setup();
    render(<GameCanvas {...t.props}/>);
    const c = screen.getByRole('img') as HTMLCanvasElement;
    expect([c.width, c.height]).toEqual([1440, 900]);
    expect(t.r.resizes.at(-1)).toEqual(fitViewport(1440, 900, 1, t.session.game().arena));
    width = 480;
    height = 800;
    fireEvent(window, new Event('resize'));
    expect([c.width, c.height]).toEqual([480, 800]);
    expect(t.r.resizes.at(-1)).toEqual(fitViewport(480, 800, 1, t.session.game().arena));
});
// T42
test("GameCanvas: uses ResizeObserver when available", async () => {
    let callback: ResizeObserverCallback = () => { };
    const disconnect = vi.fn(), observe = vi.fn();
    vi.stubGlobal('ResizeObserver', class {
        constructor(cb: ResizeObserverCallback) { callback = cb; }
        observe = observe;
        disconnect = disconnect;
    });
    vi.stubGlobal('devicePixelRatio', 2);
    const t = setup(), v = render(<GameCanvas {...t.props}/>);
    act(() => callback([{ contentRect: { width: 1000, height: 600 } } as ResizeObserverEntry], {} as ResizeObserver));
    const c = screen.getByRole('img') as HTMLCanvasElement;
    expect([c.width, c.height]).toEqual([2000, 1200]);
    expect(observe).toHaveBeenCalledTimes(1);
    v.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
});
// T43
test("GameCanvas: each frame ticks the session with the current intent, forwards events, then draws", async () => {
    const t = setup();
    await t.session.start();
    render(<GameCanvas {...t.props}/>);
    fireEvent.keyDown(screen.getByRole('img'), { key: 'ArrowUp' });
    act(() => { t.frames.prime(); t.frames.advance(3); });
    expect(t.core.calls.map(c => c.intent)).toEqual(Array.from({ length: 3 }, () => ({ kind: 'heading', angle: -Math.PI / 2 })));
    expect(t.r.draws).toHaveLength(4);
    expect(t.r.draws.at(-1)?.state).toBe(t.session.game());
    expect(t.r.events.flat()).toContainEqual(expect.objectContaining({ type: 'FoodEaten', snakeId: 'player' }));
    expect(t.r.events.every(e => e.length > 0)).toBe(true);
    expect(t.r.order).toEqual(['draw', 'draw', 'events', 'draw', 'draw']);
});
// T44
test("GameCanvas: shows a text fallback when the arena cannot be drawn", async () => {
    const t = setup();
    await t.session.start();
    render(<GameCanvas {...t.props} createRenderer={() => null}/>);
    expect(screen.getByText(ARENA_FALLBACK_TEXT)).toBeVisible();
    act(() => { t.frames.prime(); t.frames.advance(2); });
    expect(t.core.calls).toHaveLength(2);
});
// T45
test("GameCanvas: pauses ticks while paused, and stops loop and input on unmount", async () => {
    const t = setup();
    await t.session.start();
    const v = render(<StrictMode><GameCanvas {...t.props}/></StrictMode>);
    act(() => t.frames.prime());
    v.rerender(<StrictMode><GameCanvas {...t.props} paused/></StrictMode>);
    const draws = t.r.draws.length;
    act(() => t.frames.advance(10));
    expect(t.core.calls).toHaveLength(0);
    expect(t.r.draws).toHaveLength(draws + 10);
    v.rerender(<StrictMode><GameCanvas {...t.props}/></StrictMode>);
    act(() => t.frames.advance(1));
    expect(t.core.calls).toHaveLength(1);
    v.unmount();
    expect(t.frames.cancelled.length).toBeGreaterThanOrEqual(2);
    fireEvent.keyDown(window, { key: 'w' });
    act(() => t.frames.advance(1));
    expect(t.core.calls).toHaveLength(1);
});
