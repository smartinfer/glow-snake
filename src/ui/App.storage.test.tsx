import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { App } from '../App';
import { createSession } from '../app/session';
import { createNullAudio } from '../audio/port';
import { fakeFrames, recordingRenderer, scriptedCore, pinWorld, pellet, wall } from '../testkit';
import type { GameState } from '../game';
import { createPreferenceStore } from '../storage/store';
import { throwingStorage, failAfterWrites } from '../storage/fakeStorage';
import { PREFS_KEY, parsePrefs } from '../storage/prefs';
import { STORAGE_NOTICE_TEXT } from './StorageNotice';
beforeEach(() => { localStorage.clear(); vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 1600, height: 1000, left: 0, top: 0 } as DOMRect); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function setup(storage: Storage = window.localStorage) {
    let plan: (s: GameState, k: number) => GameState = pinWorld;
    const core = scriptedCore((s, k) => plan(s, k)), audio = createNullAudio(), session = createSession({ audio, core, store: createPreferenceStore(storage), seed: 2026 }), frames = fakeFrames(), r = recordingRenderer();
    const view = render(<App session={session} frameSource={frames} createRenderer={r.factory}/>);
    return { core, audio, session, view, setPlan(p: typeof plan) { plan = p; }, advance(n: number) { act(() => frames.advance(n)); }, async play() { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); }); act(() => frames.prime()); } };
}
function hud(field: string, text: string) { expect(document.querySelector(`[data-hud=${field}]`)?.textContent).toBe(text); }
function noNotice() { expect(document.querySelector('.storage-notice')).toBeNull(); }
function endGame(t: ReturnType<typeof setup>) { t.setPlan(s => wall({ ...pinWorld(s), lives: 1 })); t.advance(1); const dialog = screen.getByRole('dialog', { name: 'Game Over' }); expect(within(dialog).getByText('Final score: 30')).toBeVisible(); expect(within(dialog).getByText('Best: 30')).toBeVisible(); return dialog; }
// T26
test("App+storage: a new best is saved and shown after reopening", async () => {
    const t = setup(); noNotice(); await t.play(); t.setPlan(s => pellet(pinWorld(s))); t.advance(3); hud('score', 'Score: 30'); endGame(t);
    expect(parsePrefs(localStorage.getItem('glow-snake-arcade/v1')).bestScore).toBe(30); t.view.unmount();
    setup(); expect(within(screen.getByRole('dialog', { name: 'Glow Snake Arcade' })).getByText('Best: 30')).toBeVisible(); hud('best', 'Best: 30'); noNotice(); expect(document.body.textContent).not.toMatch(/\bsaved\b/i);
});
// T27
test("App+storage: music mode and volume are restored to the controls and the audio port after reopening", async () => {
    const t = setup(); fireEvent.click(screen.getByRole('radio', { name: 'Retro 8-bit' })); fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '35' } }); t.view.unmount();
    const reopened = setup(); expect(screen.getByRole('radio', { name: 'Retro 8-bit' })).toBeChecked(); expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('35'); expect(within(screen.getByRole('dialog')).getByText('35%')).toBeVisible();
    expect(reopened.audio.calls[0]).toEqual({ op: 'setVolume', volume: 0.35 }); await reopened.play(); expect(reopened.audio.calls.filter(c => c.op === 'setMusic').at(-1)).toEqual({ op: 'setMusic', mode: 'retro8bit' });
});
// T28
test("App+storage: unavailable storage shows the notice and play, Game Over and Restart keep page values", async () => {
    const t = setup(throwingStorage()); expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Ambient' })); fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '35' } }); await t.play();
    t.setPlan(s => pellet(pinWorld(s))); t.advance(3); hud('score', 'Score: 30'); expect(endGame(t).textContent).not.toMatch(/saved/i); expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Restart' })); hud('score', 'Score: 0'); hud('lives', 'Lives: 3'); hud('best', 'Best: 30'); expect(screen.getByRole('radio', { name: 'Ambient' })).toBeChecked(); expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('35');
    t.setPlan(pinWorld); const n = t.core.calls.length; t.advance(5); expect(t.core.calls).toHaveLength(n + 5); expect(document.body.textContent).not.toMatch(/\bsaved\b/i);
});
// T29
test("App+storage: a write failure during play raises the notice without interrupting the game", async () => {
    const t = setup(failAfterWrites(1)); noNotice(); await t.play(); t.setPlan(s => pellet(pinWorld(s))); t.advance(1); hud('score', 'Score: 10'); noNotice();
    t.advance(1); hud('score', 'Score: 20'); expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeInTheDocument();
    t.setPlan(pinWorld); const n = t.core.calls.length; t.advance(10); expect(t.core.calls).toHaveLength(n + 10); hud('best', 'Best: 20 (new!)'); expect(t.session.getSnapshot().best).toBe(20); fireEvent.click(screen.getByRole('radio', { name: 'Ambient' })); expect(screen.getByRole('radio', { name: 'Ambient' })).toBeChecked();
});
// T30
test("App: default wiring uses browser storage and shows the notice only when saving fails", () => {
    localStorage.setItem(PREFS_KEY, '{"bestScore":70,"musicMode":"ambient","volume":0.35}');
    const view = render(<App/>); expect(within(screen.getByRole('dialog')).getByText('Best: 70')).toBeVisible(); expect(screen.getByRole('radio', { name: 'Ambient' })).toBeChecked(); noNotice(); view.unmount();
    for (const storage of [throwingStorage(), undefined]) { vi.stubGlobal('localStorage', storage); const v = render(<App/>); expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeInTheDocument(); expect(within(screen.getByRole('dialog')).getByText('Best: — (no best score yet)')).toBeVisible(); v.unmount(); vi.unstubAllGlobals(); }
});
