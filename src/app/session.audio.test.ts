import { createSession } from './session';
import { createNullAudio, type AudioPort, type AudioCall } from '../audio/port';
import { createWebAudio } from '../sound/webAudio';
import { fakeAudioWindow, FakeAudioContext, graphOf, sourcesOf, busOf } from '../sound/fakeAudioContext';
import { TRACKS } from '../sound/tracks';
import { planTick } from '../sound/sequencer';
import { SFX } from '../sound/sfx';
import { createMemoryStore } from '../storage/store';
import { scriptedCore, pinWorld, pellet, collision, wall } from '../testkit';
import { STEP_DT, layoutSnake, type GameState } from '../game';
function spyAudio(port: AudioPort) { const calls: AudioCall[] = []; return { ...port, calls, unlock() { calls.push({ op: 'unlock' }); return port.unlock(); }, setMusic(mode: Parameters<AudioPort['setMusic']>[0]) { calls.push({ op: 'setMusic', mode }); port.setMusic(mode); }, setVolume(volume: number) { calls.push({ op: 'setVolume', volume }); port.setVolume(volume); }, playSfx(kind: Parameters<AudioPort['playSfx']>[0]) { calls.push({ op: 'playSfx', kind }); port.playSfx(kind); } }; }
afterEach(() => { FakeAudioContext.reset(); vi.unstubAllGlobals(); vi.useRealTimers(); });
// T23
test("session+audio: audioAvailable reflects the adapter from creation and after Play", async () => { for (const [audio, expected] of [[createWebAudio(fakeAudioWindow().win), true], [createWebAudio(fakeAudioWindow({ ctor: 'none' }).win), false], [createNullAudio(), false]] as const)
    expect(createSession({ audio, seed: 2026 }).getSnapshot().audioAvailable).toBe(expected); const audio = createWebAudio(fakeAudioWindow({ resume: 'stay-suspended' }).win), s = createSession({ audio, seed: 2026 }), fn = vi.fn(); s.subscribe(fn); expect(s.getSnapshot().audioAvailable).toBe(true); await s.start(); expect(s.getSnapshot()).toMatchObject({ phase: 'playing', audioAvailable: false }); expect(fn).toHaveBeenCalledTimes(1); });
// T24
test("session+audio: Play unlocks inside the call and starts the restored style", async () => { const f = fakeAudioWindow(), s = createSession({ audio: createWebAudio(f.win), seed: 2026, store: createMemoryStore({ bestScore: 0, musicMode: 'retro8bit', volume: .35 }) }); const p = s.start(); expect(f.contexts).toHaveLength(1); expect(f.contexts[0].resumeCalls).toBe(1); await p; const ctx = f.contexts[0], notes = planTick(TRACKS.retro8bit, { origin: 0, beat: 0 }, 0).notes; expect(graphOf(ctx).master.gain.value).toBe(.35); expect(sourcesOf(ctx).map(n => n.startedAt)).toEqual(notes.map(n => n.time)); expect(new Set(sourcesOf(ctx).map(busOf)).size).toBe(1); const old = busOf(sourcesOf(ctx)[0])!; s.selectMusic('ambient'); expect(old.gain.events.at(-1)).toEqual({ op: 'linear', value: 0, time: .05 }); });
// T25
test("session+audio: each gameplay event plays its one sound effect through the real adapter", async () => {
    const plans: ((s: GameState) => GameState)[] = [s => pellet(pinWorld(s)), s => pellet({ ...pinWorld(s), score: 20 }), s => collision(pinWorld(s)), s => wall({ ...pinWorld(s), lives: 1 }), s => { s = pinWorld(s); return { ...s, opponents: [s.opponents[0], layoutSnake('opp-2', { x: 1599, y: 500 }, 0, 12), s.opponents[2]] }; }, s => { s = pinWorld(s); return { ...s, food: [s.opponents[0].points[0], ...s.food.slice(1)] }; }];
    const expected = [['eat'], ['eat', 'extraLife'], ['lifeLost', 'respawn'], ['lifeLost', 'gameOver'], [], []];
    for (let i = 0; i < plans.length; i++) {
        const f = fakeAudioWindow(), audio = spyAudio(createWebAudio(f.win)), s = createSession({ audio, seed: 2026, core: scriptedCore(plans[i]) });
        await s.start();
        s.tick({ kind: 'none' }, STEP_DT);
        const calls = audio.calls.filter(c => c.op === 'playSfx');
        expect(calls.map(c => c.kind)).toEqual(expected[i]);
        const ctx = f.contexts[0];
        expect(sourcesOf(ctx).filter(n => busOf(n) === graphOf(ctx).sfxBus)).toHaveLength(calls.reduce((n, c) => n + SFX[c.kind].length, 0));
    }
});
// T26
test("session+audio: missing or blocked Web Audio changes nothing but audioAvailable", async () => {
    const sessions = [{}, { ctor: 'none' as const }, { resume: 'reject' as const }].map(options => createSession({ audio: createWebAudio(fakeAudioWindow(options).win), seed: 2026, core: scriptedCore((s, k) => k === 400 ? wall({ ...pinWorld(s), lives: 1 }) : k < 400 && k % 40 === 0 ? pellet(pinWorld(s)) : pinWorld(s)) }));
    const check = () => { const snaps = sessions.map(s => { const { audioAvailable: _a, ...rest } = s.getSnapshot(); return rest; }); expect(snaps[1]).toEqual(snaps[0]); expect(snaps[2]).toEqual(snaps[0]); };
    sessions.forEach(s => s.selectMusic('ambient'));
    check();
    await Promise.all(sessions.map(s => s.start()));
    check();
    for (let k = 0; k < 420; k++) {
        if (k === 410) {
            sessions.forEach(s => s.setVolume(.35));
            check();
        }
        const events = sessions.map(s => s.tick({ kind: 'none' }, STEP_DT));
        expect(events[1]).toEqual(events[0]);
        expect(events[2]).toEqual(events[0]);
        check();
    }
    sessions.forEach(s => s.restart());
    check();
    for (let k = 0; k < 60; k++) {
        const events = sessions.map(s => s.tick({ kind: 'none' }, STEP_DT));
        expect(events[1]).toEqual(events[0]);
        expect(events[2]).toEqual(events[0]);
        check();
    }
    expect(sessions.map(s => s.getSnapshot().audioAvailable)).toEqual([true, false, false]);
});
