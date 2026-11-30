import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { App } from '../App';
import { createSession } from '../app/session';
import { createNullAudio } from '../audio/port';
import { fakeFrames, recordingRenderer, scriptedCore, pinWorld, pellet, collision, wall } from '../testkit';
import { layoutSnake, normalizeAngle, TURN_RATE, STEP_DT, type GameState } from '../game';
import { STORAGE_NOTICE_TEXT } from './StorageNotice';
beforeEach(() => { vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 1600, height: 1000, left: 0, top: 0 } as DOMRect); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
function setup() { let plan: (s: GameState, k: number) => GameState = pinWorld; const core = scriptedCore((s, k) => plan(s, k)), audio = createNullAudio(), session = createSession({ audio, core, seed: 2026 }), frames = fakeFrames(), r = recordingRenderer(); const view = render(<App session={session} frameSource={frames} createRenderer={r.factory}/>); const canvas = view.container.querySelector('canvas')!; return { core, audio, session, frames, r, view, canvas, setPlan(p: typeof plan) { plan = p; }, advance(n: number) { act(() => frames.advance(n)); }, async play() { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); }); act(() => frames.prime()); } }; }
function hud(field: string, text: string) { expect(document.querySelector(`[data-hud=${field}]`)?.textContent).toBe(text); }
// T52
test("App: start screen over the live arena; Play starts a game and focuses the arena", async () => {
    const t = setup();
    expect(document.title).toBe('Glow Snake Arcade');
    expect(screen.getByRole('dialog', { name: 'Glow Snake Arcade' })).toBeVisible();
    expect(t.canvas).toHaveAttribute('role', 'img');
    expect(t.canvas).toHaveAttribute('aria-label', 'Game arena');
    expect(t.canvas.closest('.app-main')).toHaveAttribute('aria-hidden', 'true');
    act(() => { t.frames.prime(); t.frames.advance(5); });
    expect(t.r.draws).toHaveLength(6);
    expect(t.core.calls).toHaveLength(0);
    await t.play();
    hud('score', 'Score: 0');
    hud('lives', 'Lives: 3');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(t.canvas).toHaveFocus();
    expect(document.querySelector('#announcer')).toHaveTextContent('Game started. Lives: 3');
});
// T53
test("App: mouse then keyboard steering curve the snake smoothly", async () => {
    const t = setup();
    await t.play();
    fireEvent(t.canvas, new MouseEvent('pointermove', { clientX: 800, clientY: 200, bubbles: true }));
    for (let k = 0; k < 60; k++) {
        const prev = t.session.game().player, head = prev.points[0], bearing = Math.atan2(200 - head.y, 800 - head.x), gap = Math.abs(normalizeAngle(bearing - prev.heading));
        t.advance(1);
        const next = t.session.game().player.heading;
        expect(Math.abs(normalizeAngle(next - prev.heading))).toBeLessThanOrEqual(TURN_RATE * STEP_DT + 1e-9);
        expect(Math.abs(normalizeAngle(bearing - next))).toBeCloseTo(Math.max(0, gap - TURN_RATE * STEP_DT), 9);
    }
    fireEvent.keyDown(t.canvas, { key: 'ArrowUp' });
    for (let i = 0; i < 120; i++) {
        const h = t.session.game().player.heading;
        t.advance(1);
        expect(Math.abs(normalizeAngle(t.session.game().player.heading - h))).toBeLessThanOrEqual(TURN_RATE * STEP_DT + 1e-9);
        expect(t.core.calls.at(-1)?.intent).toEqual({ kind: 'heading', angle: -Math.PI / 2 });
    }
    expect(t.session.game().player.heading).toBeCloseTo(-Math.PI / 2, 6);
    for (let i = 0; i < 30; i++) {
        const y = t.session.game().player.points[0].y;
        t.advance(1);
        expect(t.session.game().player.points[0].y).toBeLessThan(y);
    }
});
// T54
test("App: journey 1 without persistence — food, extra life, crash, shield, Game Over, Restart", async () => {
    const t = setup();
    await t.play();
    t.setPlan(s => pellet(pinWorld(s)));
    t.advance(3);
    hud('score', 'Score: 30');
    hud('lives', 'Lives: 4');
    expect(t.session.game().player.points).toHaveLength(21);
    expect(document.querySelector('#announcer')).toHaveTextContent('Extra life! Lives: 4');
    expect(t.r.events.flat().filter(e => e.type === 'FoodEaten' && e.snakeId === 'player')).toHaveLength(3);
    t.setPlan(s => collision(pinWorld(s)));
    t.advance(1);
    hud('score', 'Score: 30');
    hud('lives', 'Lives: 3');
    hud('shield', 'Shielded 2.0s');
    expect(t.session.game().player.points).toHaveLength(12);
    expect(document.querySelector('#announcer')).toHaveTextContent('Lost a life — shield on for 2 seconds');
    let k = 0;
    t.setPlan(s => { k++; return k % 10 === 0 && k <= 230 ? collision(pinWorld(s)) : pinWorld(s); });
    for (let i = 0; i < 240; i++) {
        t.advance(1);
        hud('lives', 'Lives: 3');
    }
    expect(document.querySelector('[data-hud=shield]')).toBeNull();
    for (let life = 2; life >= 0; life--) {
        t.setPlan(s => collision(pinWorld(s)));
        t.advance(1);
        hud('lives', `Lives: ${life}`);
        if (life) {
            t.setPlan(pinWorld);
            t.advance(240);
        }
    }
    const dialog = screen.getByRole('dialog', { name: 'Game Over' });
    expect(within(dialog).getByText('Final score: 30')).toBeVisible();
    expect(within(dialog).getByText('Best: 30')).toBeVisible();
    expect(within(dialog).getByText('New best!')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Restart' })).toHaveFocus();
    expect(document.querySelector('#announcer')?.textContent).toBe('Game over. Final score 30');
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    hud('score', 'Score: 0');
    hud('lives', 'Lives: 3');
    hud('best', 'Best: 30');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(t.canvas).toHaveFocus();
    t.setPlan(s => pellet(pinWorld(s)));
    t.advance(4);
    expect(document.querySelector('#announcer')).toHaveTextContent('New best score!');
});
// T55
test("App: key presses on the music radios and volume slider never steer", async () => {
    const t = setup();
    await t.play();
    for (const control of [screen.getByRole('slider', { name: 'Volume' }), screen.getByRole('radio', { name: 'Ambient' })]) {
        control.focus();
        for (const key of ['ArrowUp', 'ArrowRight']) {
            const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
            fireEvent(control, e);
            expect(e.defaultPrevented).toBe(false);
        }
        const heading = t.session.game().player.heading;
        t.advance(30);
        expect(t.core.calls.slice(-30).map(c => c.intent)).toEqual(Array.from({ length: 30 }, () => ({ kind: 'none' })));
        expect(t.session.game().player.heading).toBe(heading);
    }
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(t.canvas).toHaveFocus();
    fireEvent.keyDown(t.canvas, { key: 'ArrowUp' });
    t.advance(1);
    expect(t.core.calls.at(-1)?.intent).toEqual({ kind: 'heading', angle: -Math.PI / 2 });
});
// T56
test("App: three opponents remain after an opponent crash", async () => {
    const t = setup();
    await t.play();
    t.setPlan(s => { s = pinWorld(s); return { ...s, opponents: [layoutSnake('opp-1', { x: 1, y: 500 }, Math.PI, 12), s.opponents[1], s.opponents[2]] }; });
    t.advance(1);
    expect(t.r.events.flat()).toContainEqual(expect.objectContaining({ type: 'OpponentRespawned', id: 'opp-1' }));
    expect(t.session.game().opponents.map(o => o.id)).toEqual(['opp-1', 'opp-2', 'opp-3']);
    expect(t.r.draws.at(-1)?.state.opponents).toHaveLength(3);
    hud('lives', 'Lives: 3');
});
// T57
test("App: crossing your own body during play costs no life", async () => {
    const t = setup();
    await t.play();
    t.setPlan(s => { s = pinWorld(s); const player = layoutSnake('player', { x: 800, y: 500 }, 0, 30); return { ...s, player: { ...player, points: [player.points[8], ...player.points.slice(1)] } }; });
    for (let i = 0; i < 20; i++) {
        t.advance(1);
        hud('lives', 'Lives: 3');
    }
    expect(t.r.events.flat().filter(e => e.type === 'LifeLost')).toHaveLength(0);
});
// T58
test("App: Escape returns focus to the arena; Credits opens, pauses, and closes from Start and HUD", async () => {
    const t = setup();
    let opener = screen.getByRole('button', { name: 'Credits & licences' });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole('dialog', { name: 'Credits & licences' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(opener).toHaveFocus();
    await t.play();
    opener = screen.getByRole('button', { name: 'Credits & licences' });
    opener.focus();
    fireEvent.click(opener);
    const game = t.session.game(), n = t.core.calls.length;
    t.advance(60);
    expect(t.session.game()).toBe(game);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'Escape' });
    expect(opener).toHaveFocus();
    t.advance(1);
    expect(t.core.calls).toHaveLength(n + 1);
    const radio = screen.getByRole('radio', { name: 'Arcade' });
    radio.focus();
    fireEvent.keyDown(radio, { key: 'Escape' });
    expect(t.canvas).toHaveFocus();
});
// T59
test("App: no screen contains a file input or claims saving", async () => {
    const t = setup();
    const check = () => { expect(document.querySelector('input[type=file]')).toBeNull(); expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeInTheDocument(); };
    check();
    await t.play();
    check();
    fireEvent.click(screen.getByRole('button', { name: 'Credits & licences' }));
    check();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    t.setPlan(s => wall({ ...pinWorld(s), lives: 1 }));
    t.advance(1);
    check();
    expect(screen.getByRole('dialog', { name: 'Game Over' }).textContent).not.toMatch(/saved/i);
});
// T60
test("App: every screen uses the sci-fi token frame over the arena canvas", async () => {
    const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':')) as {
        readFileSync(p: string, e: 'utf8'): string;
    };
    const css = fs.readFileSync('src/ui/styles.css', 'utf8');
    const tokens = { 'bg': '#211d2c', 'surface': '#30293c', 'fg': '#fff3db', 'muted': '#d4c2ad', 'accent': '#ffc879', 'accent-text': '#342000', 'focus': '#a8c5ff', 'danger': '#ffb4aa', 'success': '#9bd7ad', 'border': '#a08b72', 'neon': '#3df5ff', 'radius-card': '1.5rem', 'radius-control': '1rem' };
    for (const [k, v] of Object.entries(tokens))
        expect(css).toContain(`--${k}: ${v}`);
    expect(css).toMatch(/\.panel\s*\{[^}]*var\(--surface\)[^}]*2px[^}]*var\(--border\)/);
    expect(css).toContain('outline: 3px solid var(--focus)');
    expect(css).toMatch(/text-shadow:[^;]*var\(--neon\)/);
    expect(css).toMatch(/@media \(max-width: 639px\)[\s\S]*\.hud\s*\{[^}]*flex-wrap: wrap/);
    expect(css).not.toMatch(/url\(|@import|gradient|animation|transition/);
    const t = setup();
    const check = () => expect(document.querySelector('canvas.arena')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveClass('panel');
    expect(document.querySelector('.hud')).toHaveClass('panel');
    check();
    await t.play();
    fireEvent.click(screen.getByRole('button', { name: 'Credits & licences' }));
    expect(screen.getByRole('dialog')).toHaveClass('panel');
    check();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    t.setPlan(s => wall({ ...pinWorld(s), lives: 1 }));
    t.advance(1);
    expect(screen.getByRole('dialog')).toHaveClass('panel');
    check();
});
