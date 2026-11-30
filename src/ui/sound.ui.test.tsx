import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { App } from '../App';
import { AudioControls, AUDIO_UNAVAILABLE_TEXT } from './AudioControls';
import { CreditsDialog, GRAPHICS_CREDIT_TEXT } from './CreditsDialog';
import { MUSIC_NOTICES } from '../sound/notices';
import { createSession } from '../app/session';
import { createWebAudio } from '../sound/webAudio';
import { fakeAudioWindow, FakeAudioContext, sourcesOf } from '../sound/fakeAudioContext';
import { createPreferenceStore } from '../storage/store';
import { throwingStorage } from '../storage/fakeStorage';
import { fakeFrames, recordingRenderer, scriptedCore, pinWorld, wall } from '../testkit';
import type { GameState } from '../game';
beforeEach(() => { localStorage.clear(); vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 1600, height: 1000, left: 0, top: 0 } as DOMRect); });
afterEach(() => { cleanup(); FakeAudioContext.reset(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
function setup(options: Parameters<typeof fakeAudioWindow>[0] = {}, storage: Storage = localStorage) { const f = fakeAudioWindow(options); let plan: (s: GameState) => GameState = pinWorld; const core = scriptedCore(s => plan(s)), session = createSession({ audio: createWebAudio(f.win), core, seed: 2026, store: createPreferenceStore(storage) }), frames = fakeFrames(), r = recordingRenderer(), view = render(<App session={session} frameSource={frames} createRenderer={r.factory}/>); return { f, core, session, frames, view, setPlan(p: typeof plan) { plan = p; } }; }
// T27
test("AudioControls: the unavailable message shows only when sound is unavailable, with no preview label", () => { const onMode = vi.fn(), onVolume = vi.fn(); const props = { mode: 'arcade' as const, volume: .6, onMode, onVolume }; const v = render(<AudioControls {...props} available={false}/>); expect(screen.getByText(AUDIO_UNAVAILABLE_TEXT)).toBeVisible(); for (const available of [false, true]) {
    v.rerender(<AudioControls {...props} available={available}/>);
    expect(v.container.textContent).not.toMatch(/preview|placeholder|not connected/i);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    fireEvent.click(screen.getByRole('radio', { name: 'Ambient' }));
    expect(onMode).toHaveBeenLastCalledWith('ambient');
    fireEvent.change(screen.getByRole('slider'), { target: { value: '35' } });
    expect(onVolume).toHaveBeenLastCalledWith(.35);
    expect(v.container.querySelector('input[type=file]')).toBeNull();
} expect(screen.queryByText(AUDIO_UNAVAILABLE_TEXT)).toBeNull(); });
// T28
test("CreditsDialog: lists every music licence notice and the graphics line", () => { const onClose = vi.fn(); render(<CreditsDialog onClose={onClose}/>); expect(screen.getAllByRole('listitem').map(n => n.textContent)).toEqual(MUSIC_NOTICES.map(n => n.text)); screen.getAllByRole('listitem').forEach(n => expect(n).toHaveTextContent('CC0 1.0')); expect(screen.getByText(GRAPHICS_CREDIT_TEXT)).toBeVisible(); expect(screen.getByRole('dialog', { name: 'Credits & licences' }).textContent).not.toMatch(/placeholder|not connected/i); expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus(); fireEvent.keyDown(document.activeElement!, { key: 'Escape' }); expect(onClose).toHaveBeenCalledTimes(1); });
// T29
test("App+audio: Play unlocks Web Audio within the click, and missing or blocked audio shows the message while play continues", async () => { for (const options of [{}, { ctor: 'none' as const }, { resume: 'stay-suspended' as const }, { resume: 'never' as const }]) {
    const t = setup(options);
    expect(screen.queryAllByText(AUDIO_UNAVAILABLE_TEXT).length > 0).toBe(options.ctor === 'none');
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); });
    if (options.ctor !== 'none') {
        expect(t.f.contexts).toHaveLength(1);
        expect(t.f.contexts[0].resumeCalls).toBe(1);
    }
    if (options.resume === 'never') {
        expect(screen.getByRole('button', { name: 'Starting…' })).toBeVisible();
        await act(async () => t.f.timers.runTimeouts());
    }
    else
        await act(async () => { });
    expect(document.querySelector('[data-hud=score]')).toHaveTextContent('Score: 0');
    expect(document.querySelector('[data-hud=lives]')).toHaveTextContent('Lives: 3');
    expect(screen.queryAllByText(AUDIO_UNAVAILABLE_TEXT).length > 0).toBe(options.ctor === 'none' || !!options.resume);
    act(() => { t.frames.prime(); t.frames.advance(5); });
    expect(t.core.calls).toHaveLength(5);
    if (!options.ctor && !options.resume)
        expect(sourcesOf(t.f.contexts[0]).length).toBeGreaterThan(0);
    t.view.unmount();
} });
// T30
test("App: no screen offers local music files, accounts, online play or purchases", async () => { for (const missing of [false, true]) {
    const t = setup(missing ? { ctor: 'none' } : {}, missing ? throwingStorage() : localStorage);
    const check = () => { expect(document.querySelector('input[type=file], [accept], [webkitdirectory]')).toBeNull(); for (const group of screen.queryAllByRole('group', { name: 'Music' }))
        expect(within(group).getAllByRole('radio')).toHaveLength(3); expect(document.body.textContent).not.toMatch(/\b(upload|choose (a )?file|local file|sign in|sign up|log ?in|password|account|subscribe|purchase|buy|multiplayer)\b/i); expect(document.body.textContent).not.toMatch(/preview|placeholder|not connected yet/i); };
    check();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); });
    act(() => t.frames.prime());
    check();
    fireEvent.click(screen.getByRole('button', { name: 'Credits & licences' }));
    check();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    t.setPlan(s => wall({ ...pinWorld(s), lives: 1 }));
    act(() => t.frames.advance(1));
    expect(screen.getByRole('dialog', { name: 'Game Over' })).toBeVisible();
    check();
    t.view.unmount();
} });
// T31
test("App: default wiring uses the browser's Web Audio when present", async () => { vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] }); for (const ctor of ['standard', 'webkit', 'none']) {
    FakeAudioContext.reset();
    vi.stubGlobal('AudioContext', ctor === 'standard' ? FakeAudioContext : undefined);
    vi.stubGlobal('webkitAudioContext', ctor === 'webkit' ? FakeAudioContext : undefined);
    const v = render(<App />);
    expect(FakeAudioContext.instances).toHaveLength(0);
    if (ctor === 'none')
        expect(screen.getAllByText(AUDIO_UNAVAILABLE_TEXT).length).toBeGreaterThan(0);
    else {
        expect(screen.queryAllByText(AUDIO_UNAVAILABLE_TEXT)).toHaveLength(0);
        act(() => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); });
        expect(FakeAudioContext.instances).toHaveLength(1);
        expect(FakeAudioContext.instances[0].resumeCalls).toBe(1);
        await act(async () => { });
        expect(document.querySelector('[data-hud=score]')).toHaveTextContent('Score: 0');
        expect(screen.queryAllByText(AUDIO_UNAVAILABLE_TEXT)).toHaveLength(0);
    }
    v.unmount();
    vi.unstubAllGlobals();
} });
