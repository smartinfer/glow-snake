import { createWebAudio } from './webAudio';
import { fakeAudioWindow, FakeAudioContext, FakeGain, FakeOscillator, FakeBufferSource, graphOf, sourcesOf, busOf } from './fakeAudioContext';
import { MUSIC_MODES, type MusicMode, type SfxKind } from '../audio/port';
import { TRACKS } from './tracks';
import { planTick, notesInWindow, type TimedNote } from './sequencer';
import { SFX } from './sfx';
afterEach(() => { FakeAudioContext.reset(); vi.restoreAllMocks(); });
function checkNotes(ctx: FakeAudioContext, sources: ReturnType<typeof sourcesOf>, notes: TimedNote[], mode: MusicMode, bus: FakeGain) {
    expect(sources).toHaveLength(notes.length);
    sources.forEach((s, i) => {
        const n = notes[i], v = TRACKS[mode].voices.find(v => v.id === n.voice)!;
        expect(s.startedAt).toBe(n.time);
        expect(busOf(s)).toBe(bus);
        if (v.wave === 'noise') {
            expect(s).toBeInstanceOf(FakeBufferSource);
            expect((s as FakeBufferSource).buffer).toBe(ctx.buffers[0]);
        }
        else {
            expect(s).toBeInstanceOf(FakeOscillator);
            expect((s as FakeOscillator).type).toBe(v.wave);
            expect((s as FakeOscillator).frequency.events).toEqual([{ op: 'set', value: n.freq, time: n.time }]);
        }
        const env = s.outputs[0] as FakeGain, end = n.time + Math.max(n.duration, v.attack + v.decay) + v.release;
        expect(env.gain.events).toEqual([{ op: 'set', value: 0, time: n.time }, { op: 'linear', value: n.gain * v.gain, time: n.time + v.attack }, { op: 'linear', value: n.gain * v.gain * v.sustain, time: n.time + v.attack + v.decay }, { op: 'set', value: n.gain * v.gain * v.sustain, time: n.time + Math.max(n.duration, v.attack + v.decay) }, { op: 'linear', value: 0, time: end }]);
        expect(s.stoppedAt).toBe(end);
    });
}
// T12
test("webAudio: without an AudioContext the adapter is silent and never throws", async () => {
    const f = fakeAudioWindow({ ctor: 'none' }), bad = Object.defineProperty({}, 'AudioContext', { get() { throw new Error('denied'); } }) as Window;
    for (const win of [f.win, bad]) {
        const a = createWebAudio(win);
        expect(a.available()).toBe(false);
        expect(await a.unlock()).toBe(false);
        expect(() => { a.setMusic('ambient'); a.setVolume(.5); a.playSfx('eat'); }).not.toThrow();
        expect(a.outputLevel()).toBe(0);
    }
    expect(f.contexts).toHaveLength(0);
    expect(f.timers.intervals).toHaveLength(0);
    expect(f.timers.timeouts).toHaveLength(0);
});
// T13
test("webAudio: unlock builds one context inside the call, resumes it and starts the 25 ms scheduler", async () => {
    for (const ctor of ['standard', 'webkit'] as const) {
        const f = fakeAudioWindow({ ctor }), a = createWebAudio(f.win);
        expect(a.available()).toBe(true);
        expect(f.contexts).toHaveLength(0);
        expect(f.timers.intervals).toHaveLength(0);
        expect(f.timers.timeouts).toHaveLength(0);
        a.setVolume(.35);
        const p = a.unlock();
        expect(f.contexts).toHaveLength(1);
        const ctx = f.contexts[0];
        expect(ctx.resumeCalls).toBe(1);
        expect(a.unlock()).toBe(p);
        const g = graphOf(ctx);
        expect(ctx.nodes.map(n => n.kind)).toEqual(['gain', 'compressor', 'analyser', 'gain']);
        expect(g.master.outputs).toEqual([g.compressor]);
        expect(g.compressor.outputs).toEqual([g.analyser]);
        expect(g.analyser.outputs).toEqual([ctx.destination]);
        expect(g.sfxBus.outputs).toEqual([g.master]);
        expect(g.master.gain.value).toBe(.35);
        expect(g.analyser.fftSize).toBe(2048);
        expect(ctx.buffers).toHaveLength(1);
        expect(ctx.buffers[0]).toMatchObject({ channels: 1, length: 48000, rate: 48000 });
        expect(ctx.buffers[0].getChannelData(0).every(n => n >= -1 && n <= 1)).toBe(true);
        expect(await p).toBe(true);
        expect(f.timers.intervals.map(t => t.ms)).toEqual([25]);
        expect(f.timers.timeouts.every(t => t.cleared)).toBe(true);
        expect(await a.unlock()).toBe(true);
        expect(f.contexts).toHaveLength(1);
    }
});
// T14
test("webAudio: unlock failures resolve false and leave a silent, unavailable adapter", async () => {
    for (const options of [{ throwOnConstruct: true }, { resume: 'reject' as const }, { resume: 'stay-suspended' as const }, { resume: 'never' as const }]) {
        const f = fakeAudioWindow(options), a = createWebAudio(f.win);
        let done = false;
        const p = a.unlock();
        void p.then(() => { done = true; });
        if (options.resume === 'never') {
            await Promise.resolve();
            expect(done).toBe(false);
            expect(f.timers.timeouts.map(t => t.ms)).toEqual([300]);
            f.timers.runTimeouts();
        }
        expect(await p).toBe(false);
        expect(a.available()).toBe(false);
        expect(f.timers.intervals).toHaveLength(0);
        const n = f.contexts.length, count = f.contexts[0]?.nodes.length;
        expect(await a.unlock()).toBe(false);
        expect(f.contexts).toHaveLength(n);
        expect(() => { a.setMusic('arcade'); a.setVolume(.4); a.playSfx('eat'); }).not.toThrow();
        expect(f.contexts[0]?.nodes.length).toBe(count);
        expect(a.outputLevel()).toBe(0);
    }
    for (const method of ['createGain', 'resume'] as const) {
        const f = fakeAudioWindow(), a = createWebAudio(f.win);
        const spy = vi.spyOn(FakeAudioContext.prototype, method).mockImplementation(() => { throw new Error('provider'); });
        expect(await a.unlock()).toBe(false);
        expect(a.available()).toBe(false);
        spy.mockRestore();
    }
    const f = fakeAudioWindow({ resume: 'never' }), a = createWebAudio(f.win), p = a.unlock();
    f.contexts[0].state = 'running';
    f.timers.runTimeouts();
    expect(await p).toBe(true);
});
// T15
test("webAudio: setMusic schedules only the selected track's notes for each mode", async () => {
    for (const mode of MUSIC_MODES) {
        const f = fakeAudioWindow(), a = createWebAudio(f.win);
        await a.unlock();
        const ctx = f.contexts[0];
        a.setMusic(mode);
        const bus = ctx.nodes[4] as FakeGain;
        expect(bus.outputs).toEqual([graphOf(ctx).master]);
        expect(bus.gain.events).toEqual([{ op: 'set', value: 0, time: 0 }, { op: 'linear', value: 1, time: .05 }]);
        let cursor = { origin: 0, beat: 0 };
        const notes: TimedNote[] = [];
        for (let i = 0; i <= 40; i++) {
            const now = .025 * i;
            if (i) {
                f.setTime(now);
                f.timers.runIntervals();
            }
            const p = planTick(TRACKS[mode], cursor, now);
            cursor = p.cursor;
            notes.push(...p.notes);
        }
        checkNotes(ctx, sourcesOf(ctx), notes, mode, bus);
        expect(sourcesOf(ctx).some(s => s.startedAt === 0)).toBe(true);
    }
});
// T16
test("webAudio: switching style crossfades over 50 ms and the old style stops scheduling", async () => {
    const f = fakeAudioWindow(), a = createWebAudio(f.win);
    await a.unlock();
    a.setMusic('arcade');
    const ctx = f.contexts[0];
    for (let i = 1; i <= 40; i++) {
        f.setTime(.025 * i);
        f.timers.runIntervals();
    }
    for (const [mode, t] of [['ambient', 1], ['retro8bit', 2]] as const) {
        const old = busOf(sourcesOf(ctx).at(-1)!)!, before = sourcesOf(ctx).length;
        f.setTime(t);
        a.setMusic(mode);
        const bus = busOf(sourcesOf(ctx)[before])!;
        expect(old.gain.events.slice(-3)).toEqual([{ op: 'cancel', time: t }, { op: 'set', value: 1, time: t }, { op: 'linear', value: 0, time: t + .05 }]);
        expect(bus.gain.events).toEqual([{ op: 'set', value: 0, time: t }, { op: 'linear', value: 1, time: t + .05 }]);
        let cursor: {
            origin: number;
            beat: number;
        } = { origin: t, beat: 0 };
        const notes: TimedNote[] = [];
        for (const now of [t, t + .025, t + .05, t + .075, t + .1, t + .125, t + .15]) {
            if (now !== t) {
                f.setTime(now);
                f.timers.runIntervals();
            }
            const p = planTick(TRACKS[mode], cursor, now);
            cursor = p.cursor;
            notes.push(...p.notes);
            if (now === t + .125)
                expect(old.disconnected).toBe(false);
        }
        expect(old.disconnected).toBe(true);
        checkNotes(ctx, sourcesOf(ctx).slice(before), notes, mode, bus);
    }
});
// T17
test("webAudio: a style chosen before unlock starts at unlock; repeating it changes nothing; unknown modes are ignored", async () => {
    const f = fakeAudioWindow(), a = createWebAudio(f.win);
    a.setMusic('retro8bit');
    expect(f.contexts).toHaveLength(0);
    f.setTime(.5);
    await a.unlock();
    const ctx = f.contexts[0], bus = busOf(sourcesOf(ctx)[0])!;
    checkNotes(ctx, sourcesOf(ctx), planTick(TRACKS.retro8bit, { origin: .5, beat: 0 }, .5).notes, 'retro8bit', bus);
    const n = ctx.nodes.length;
    a.setMusic('retro8bit');
    a.setMusic('local-file' as MusicMode);
    expect(ctx.nodes).toHaveLength(n);
    f.setTime(.6);
    f.timers.runIntervals();
    sourcesOf(ctx).forEach(s => expect(busOf(s)).toBe(bus));
    const other = fakeAudioWindow(), b = createWebAudio(other.win);
    await b.unlock();
    expect(other.contexts[0].nodes).toHaveLength(4);
});
// T18
test("webAudio: volume ramps the master gain to the clamped value and 0 is silent", async () => {
    const f = fakeAudioWindow(), a = createWebAudio(f.win);
    expect(a.outputLevel()).toBe(0);
    await a.unlock();
    f.setTime(.5);
    const { master, analyser } = graphOf(f.contexts[0]);
    a.setVolume(.35);
    expect(master.gain.events.slice(-3)).toEqual([{ op: 'cancel', time: .5 }, { op: 'set', value: .6, time: .5 }, { op: 'linear', value: .35, time: .52 }]);
    for (const [v, w] of [[1.7, 1], [-1, 0]]) {
        a.setVolume(v);
        expect(master.gain.events.at(-1)).toEqual({ op: 'linear', value: w, time: .52 });
    }
    const n = master.gain.events.length;
    a.setVolume(NaN);
    a.setVolume(Infinity);
    expect(master.gain.events).toHaveLength(n);
    analyser.level = .4;
    a.setVolume(.6);
    expect(a.outputLevel()).toBeCloseTo(.4, 7);
    a.setVolume(0);
    expect(a.outputLevel()).toBe(0);
    a.setVolume(.6);
    analyser.level = NaN;
    expect(a.outputLevel()).toBe(0);
    analyser.level = 2;
    expect(a.outputLevel()).toBe(1);
    vi.spyOn(master.gain, 'cancelScheduledValues').mockImplementation(() => { throw new Error('parameter'); });
    expect(() => a.setVolume(.3)).not.toThrow();
    vi.spyOn(analyser, 'getFloatTimeDomainData').mockImplementation(() => { throw new Error('analyser'); });
    expect(a.outputLevel()).toBe(0);
});
// T19
test("webAudio: every sound-effect kind creates its synthesized voices on the effects bus", async () => {
    const f = fakeAudioWindow(), a = createWebAudio(f.win);
    a.playSfx('eat');
    expect(f.contexts).toHaveLength(0);
    await a.unlock();
    f.setTime(2);
    const ctx = f.contexts[0], bus = graphOf(ctx).sfxBus;
    for (const kind of Object.keys(SFX) as SfxKind[]) {
        const before = sourcesOf(ctx).length;
        a.playSfx(kind);
        const added = sourcesOf(ctx).slice(before);
        expect(added).toHaveLength(SFX[kind].length);
        added.forEach((node, i) => { const s = SFX[kind][i], start = 2 + s.at, stop = start + s.dur; expect(node.startedAt).toBe(start); expect(node.stoppedAt).toBe(stop); expect(busOf(node)).toBe(bus); if (node instanceof FakeOscillator)
            expect(node.frequency.events).toEqual([{ op: 'set', value: s.from, time: start }, { op: 'linear', value: s.to, time: stop }]); expect((node.outputs[0] as FakeGain).gain.events).toEqual([{ op: 'set', value: 0, time: start }, { op: 'linear', value: s.gain, time: start + Math.min(.01, s.dur / 4) }, { op: 'linear', value: 0, time: stop }]); });
    }
    const n = ctx.nodes.length;
    a.playSfx('boom' as SfxKind);
    a.playSfx('toString' as SfxKind);
    expect(ctx.nodes).toHaveLength(n);
    vi.spyOn(ctx, 'createOscillator').mockImplementation(() => { throw new Error('source'); });
    expect(() => a.playSfx('eat')).not.toThrow();
    expect(() => a.setMusic('ambient')).not.toThrow();
});
// T20
test("webAudio: after a stall the scheduler resumes from the context clock within the look-ahead", async () => {
    const f = fakeAudioWindow(), a = createWebAudio(f.win);
    await a.unlock();
    a.setMusic('arcade');
    const ctx = f.contexts[0];
    for (let i = 1; i <= 20; i++) {
        f.setTime(i * .025);
        f.timers.runIntervals();
    }
    const before = sourcesOf(ctx).length;
    f.setTime(30);
    f.timers.runIntervals();
    const added = sourcesOf(ctx).slice(before);
    expect(added).toHaveLength(notesInWindow(TRACKS.arcade, 30 * 140 / 60, 30.1 * 140 / 60).length);
    added.forEach(s => { expect(s.startedAt!).toBeGreaterThanOrEqual(30); expect(s.startedAt!).toBeLessThan(30.1); });
    vi.spyOn(ctx, 'createOscillator').mockImplementationOnce(() => { throw new Error('source'); });
    f.setTime(31);
    expect(() => f.timers.runIntervals()).not.toThrow();
    for (let i = 0; i <= 40; i++) {
        f.setTime(32 + i * .025);
        expect(() => f.timers.runIntervals()).not.toThrow();
    }
    expect(sourcesOf(ctx).length).toBeGreaterThan(before + added.length);
});
