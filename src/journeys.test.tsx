import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { App } from './App';
import { createSession } from './app/session';
import type { AudioPort, AudioCall, MusicMode } from './audio/port';
import { createWebAudio } from './sound/webAudio';
import { fakeAudioWindow, FakeAudioContext, FakeOscillator, graphOf, sourcesOf, busOf } from './sound/fakeAudioContext';
import { TRACKS, midiToFreq } from './sound/tracks';
import { planTick } from './sound/sequencer';
import { SFX } from './sound/sfx';
import { createPreferenceStore } from './storage/store';
import { throwingStorage } from './storage/fakeStorage';
import { PREFS_KEY, parsePrefs } from './storage/prefs';
import { AUDIO_UNAVAILABLE_TEXT } from './ui/AudioControls';
import { STORAGE_NOTICE_TEXT } from './ui/StorageNotice';
import { fakeFrames, recordingRenderer, scriptedCore, pinWorld, pellet, collision, wall } from './testkit';
import { normalizeAngle, TURN_RATE, STEP_DT, type GameState } from './game';
import { fitViewport } from './render/viewport';
function spyAudio(port: AudioPort) { const calls: AudioCall[] = []; return { ...port, calls, unlock() { calls.push({ op: 'unlock' }); return port.unlock(); }, setMusic(mode: MusicMode) { calls.push({ op: 'setMusic', mode }); port.setMusic(mode); }, setVolume(volume: number) { calls.push({ op: 'setVolume', volume }); port.setVolume(volume); }, playSfx(kind: Parameters<AudioPort['playSfx']>[0]) { calls.push({ op: 'playSfx', kind }); port.playSfx(kind); } }; }
let rect = { width: 1600, height: 1000, left: 0, top: 0 };
beforeEach(() => { localStorage.clear(); rect = { width: 1600, height: 1000, left: 0, top: 0 }; vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect as DOMRect); });
afterEach(() => { cleanup(); FakeAudioContext.reset(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
function setup(storage: Storage = localStorage) { const f = fakeAudioWindow(); let plan: (s: GameState, k: number) => GameState = pinWorld; const core = scriptedCore((s, k) => plan(s, k)), audio = spyAudio(createWebAudio(f.win)), session = createSession({ audio, core, seed: 2026, store: createPreferenceStore(storage) }), frames = fakeFrames(), r = recordingRenderer(); const view = render(<App session={session} frameSource={frames} createRenderer={r.factory}/>), canvas = view.container.querySelector('canvas')!; return { f, core, audio, session, frames, r, view, canvas, setPlan(p: typeof plan) { plan = p; }, advance(n: number) { act(() => frames.advance(n)); }, async play() { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); }); act(() => frames.prime()); } }; }
function hud(field: string, text: string) { expect(document.querySelector(`[data-hud=${field}]`)?.textContent).toBe(text); }
const sfxCalls = (t: ReturnType<typeof setup>) => t.audio.calls.filter(c => c.op === 'playSfx').map(c => c.kind);
const sfxSources = (t: ReturnType<typeof setup>) => sourcesOf(t.f.contexts[0]).filter(s => busOf(s) === graphOf(t.f.contexts[0]).sfxBus);
// T32
test("journey 1: collect food, recover, and play again — with sound effects and a locally saved best", async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    vi.stubGlobal('devicePixelRatio', 1);
    const t = setup();
    expect(document.querySelector('.storage-notice')).toBeNull();
    expect(screen.queryAllByText(AUDIO_UNAVAILABLE_TEXT)).toHaveLength(0);
    await t.play();
    const musicBus = busOf(sourcesOf(t.f.contexts[0])[0])!;
    fireEvent(t.canvas, new MouseEvent('pointermove', { clientX: 800, clientY: 200, bubbles: true }));
    for (let k = 0; k < 30; k++) {
        const h = t.session.game().player.heading;
        t.advance(1);
        expect(Math.abs(normalizeAngle(t.session.game().player.heading - h))).toBeLessThanOrEqual(TURN_RATE * STEP_DT + 1e-9);
    }
    fireEvent.keyDown(t.canvas, { key: 'ArrowUp' });
    t.advance(120);
    expect(t.core.calls.at(-1)?.intent).toEqual({ kind: 'heading', angle: -Math.PI / 2 });
    for (let i = 0; i < 30; i++) {
        const y = t.session.game().player.points[0].y;
        t.advance(1);
        expect(t.session.game().player.points[0].y).toBeLessThan(y);
    }
    rect = { width: 480, height: 800, left: 0, top: 0 };
    fireEvent(window, new Event('resize'));
    const vp = fitViewport(480, 800, 1, t.session.game().arena);
    expect(t.canvas.width).toBe(vp.pixelWidth);
    expect(t.canvas.height).toBe(vp.pixelHeight);
    expect(t.r.draws.at(-1)?.state.opponents).toHaveLength(3);
    t.setPlan(s => pellet(pinWorld(s)));
    t.advance(3);
    hud('score', 'Score: 30');
    hud('lives', 'Lives: 4');
    expect(sfxCalls(t)).toEqual(['eat', 'eat', 'eat', 'extraLife']);
    expect(sfxSources(t)).toHaveLength(3 * SFX.eat.length + SFX.extraLife.length);
    t.setPlan(s => collision(pinWorld(s)));
    t.advance(1);
    hud('lives', 'Lives: 3');
    hud('score', 'Score: 30');
    hud('shield', 'Shielded 2.0s');
    expect(t.session.game().player.points).toHaveLength(12);
    expect(sfxCalls(t).slice(-2)).toEqual(['lifeLost', 'respawn']);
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
    for (const text of ['Final score: 30', 'Best: 30', 'New best!'])
        expect(within(dialog).getByText(text)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Restart' })).toHaveFocus();
    expect(sfxCalls(t).at(-1)).toBe('gameOver');
    expect(parsePrefs(localStorage.getItem(PREFS_KEY)).bestScore).toBe(30);
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    hud('score', 'Score: 0');
    hud('lives', 'Lives: 3');
    hud('best', 'Best: 30');
    expect(t.f.contexts).toHaveLength(1);
    expect(musicBus.disconnected).toBe(false);
    expect(parsePrefs(localStorage.getItem(PREFS_KEY)).bestScore).toBe(30);
});
// T33
test("journey 2: choose music and return later — each style heard, volume audible, restored after reopening", async () => {
    const t = setup();
    await t.play();
    const ctx = t.f.contexts[0];
    expect(sourcesOf(ctx).length).toBeGreaterThan(0);
    sourcesOf(ctx).forEach(s => { if (s instanceof FakeOscillator)
        expect(['square', 'sawtooth']).toContain(s.type);
    else
        expect(s.kind).toBe('bufferSource'); });
    for (const [mode, label, time] of [['ambient', 'Ambient', 1], ['retro8bit', 'Retro 8-bit', 2]] as const) {
        const before = sourcesOf(ctx).length, old = busOf(sourcesOf(ctx).at(-1)!)!;
        t.f.setTime(time);
        fireEvent.click(screen.getByRole('radio', { name: label }));
        expect(old.gain.events.at(-1)).toEqual({ op: 'linear', value: 0, time: time + .05 });
        for (let i = 1; i <= 40; i++) {
            t.f.setTime(time + i * .025);
            t.f.timers.runIntervals();
        }
        const added = sourcesOf(ctx).slice(before);
        expect(added.length).toBeGreaterThan(0);
        const frequencies = TRACKS[mode].notes.filter(n => n.midi !== null).map(n => midiToFreq(n.midi!));
        added.forEach(s => { expect(busOf(s)).not.toBe(old); if (s instanceof FakeOscillator) {
            expect(mode === 'ambient' ? ['sine', 'triangle'] : ['square', 'triangle']).toContain(s.type);
            expect(frequencies).toContain(s.frequency.events[0].value);
        }
        else {
            expect(mode).toBe('retro8bit');
            expect(s.kind).toBe('bufferSource');
        } });
    }
    const slider = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.change(slider, { target: { value: '35' } });
    expect(graphOf(ctx).master.gain.events.at(-1)).toMatchObject({ op: 'linear', value: .35 });
    graphOf(ctx).analyser.level = .3;
    expect(t.audio.outputLevel()).toBeGreaterThan(0);
    fireEvent.change(slider, { target: { value: '0' } });
    expect(t.audio.outputLevel()).toBe(0);
    fireEvent.change(slider, { target: { value: '35' } });
    const before = sfxSources(t).length;
    t.setPlan(s => pellet(pinWorld(s)));
    t.advance(1);
    expect(sfxSources(t)).toHaveLength(before + SFX.eat.length);
    expect(document.querySelector('input[type=file]')).toBeNull();
    t.view.unmount();
    const next = setup();
    expect(screen.getByRole('radio', { name: 'Retro 8-bit' })).toBeChecked();
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('35');
    expect(within(screen.getByRole('dialog')).getByText('35%')).toBeVisible();
    expect(screen.queryAllByText(AUDIO_UNAVAILABLE_TEXT)).toHaveLength(0);
    await next.play();
    const fresh = next.f.contexts[0];
    expect(graphOf(fresh).master.gain.value).toBe(.35);
    const notes = planTick(TRACKS.retro8bit, { origin: 0, beat: 0 }, 0).notes;
    expect(sourcesOf(fresh).map(s => s.startedAt)).toEqual(notes.map(n => n.time));
    expect(sourcesOf(fresh).map(s => s instanceof FakeOscillator ? s.frequency.events[0].value : 0)).toEqual(notes.map(n => n.freq));
    expect(document.querySelector('input[type=file]')).toBeNull();
});
// T34
test("journey 3: keep playing when saving fails — page values, notice and music preferences applied", async () => {
    const t = setup(throwingStorage());
    expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: 'Ambient' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '35' } });
    expect(t.f.contexts).toHaveLength(0);
    await t.play();
    expect(t.f.contexts).toHaveLength(1);
    const ctx = t.f.contexts[0];
    expect(graphOf(ctx).master.gain.value).toBe(.35);
    sourcesOf(ctx).forEach(s => { expect(s).toBeInstanceOf(FakeOscillator); expect(['sine', 'triangle']).toContain((s as FakeOscillator).type); });
    const bus = busOf(sourcesOf(ctx)[0]);
    t.setPlan(s => pellet(pinWorld(s)));
    t.advance(3);
    hud('score', 'Score: 30');
    t.setPlan(s => wall({ ...pinWorld(s), lives: 1 }));
    t.advance(1);
    const dialog = screen.getByRole('dialog', { name: 'Game Over' });
    expect(within(dialog).getByText('Final score: 30')).toBeVisible();
    expect(within(dialog).getByText('Best: 30')).toBeVisible();
    expect(dialog.textContent).not.toMatch(/saved/i);
    expect(screen.getByText(STORAGE_NOTICE_TEXT)).toBeVisible();
    const n = ctx.nodes.length;
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    hud('score', 'Score: 0');
    hud('lives', 'Lives: 3');
    hud('best', 'Best: 30');
    expect(screen.getByRole('radio', { name: 'Ambient' })).toBeChecked();
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('35');
    expect(ctx.nodes).toHaveLength(n);
    expect(bus?.disconnected).toBe(false);
    expect(document.body.textContent).not.toMatch(/\bsaved\b/i);
});
