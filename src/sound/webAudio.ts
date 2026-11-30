import { MUSIC_MODES, type AudioPort, type MusicMode } from '../audio/port';
import { TRACKS, type Wave } from './tracks';
import { planTick, TICK_MS, LOOKAHEAD_S, type Cursor } from './sequencer';
import { SFX } from './sfx';
export const CROSSFADE_S = 0.05;
export const VOLUME_RAMP_S = 0.02;
export const UNLOCK_TIMEOUT_MS = 300;
export function createWebAudio(win: Window): AudioPort {
    const silent: AudioPort = { unlock: () => Promise.resolve(false), setMusic() {}, setVolume() {}, playSfx() {}, available: () => false, outputLevel: () => 0 };
    let Ctor: typeof AudioContext;
    try {
        const host = win as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
        const candidate = host.AudioContext ?? host.webkitAudioContext;
        if (typeof candidate !== 'function') return silent;
        Ctor = candidate;
    } catch { return silent; }
    let phase: 'idle' | 'unlocking' | 'running' | 'failed' = 'idle', mode: MusicMode | null = null, volume = 0.6;
    let ctx: AudioContext, master: GainNode, analyser: AnalyserNode, sfxBus: GainNode, noise: AudioBuffer;
    let pending: Promise<boolean>;
    let current: { mode: MusicMode; bus: GainNode; cursor: Cursor } | null = null;
    const retired: { bus: GainNode; at: number }[] = [];
    function source(wave: Wave, freq: number, time: number): OscillatorNode | AudioBufferSourceNode {
        if (wave === 'noise') { const node = ctx.createBufferSource(); node.buffer = noise; return node; }
        const node = ctx.createOscillator(); node.type = wave; node.frequency.setValueAtTime(freq, time); return node;
    }
    function pass(now: number) {
        if (!current) return;
        const track = TRACKS[current.mode], plan = planTick(track, current.cursor, now);
        current.cursor = plan.cursor;
        for (const n of plan.notes) {
            const v = track.voices.find(v => v.id === n.voice)!;
            const node = source(v.wave, n.freq, n.time), env = ctx.createGain(), peak = n.gain * v.gain;
            const hold = Math.max(n.duration, v.attack + v.decay), end = n.time + hold + v.release;
            env.gain.setValueAtTime(0, n.time);
            env.gain.linearRampToValueAtTime(peak, n.time + v.attack);
            env.gain.linearRampToValueAtTime(peak * v.sustain, n.time + v.attack + v.decay);
            env.gain.setValueAtTime(peak * v.sustain, n.time + hold);
            env.gain.linearRampToValueAtTime(0, end);
            node.connect(env); env.connect(current.bus); node.start(n.time); node.stop(end);
        }
    }
    function startTrack(m: MusicMode) {
        if (current?.mode === m) return;
        const t = ctx.currentTime;
        if (current) {
            current.bus.gain.cancelScheduledValues(t);
            current.bus.gain.setValueAtTime(current.bus.gain.value, t);
            current.bus.gain.linearRampToValueAtTime(0, t + CROSSFADE_S);
            retired.push({ bus: current.bus, at: t + (CROSSFADE_S + LOOKAHEAD_S) });
        }
        const bus = ctx.createGain(); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(1, t + CROSSFADE_S); bus.connect(master);
        current = { mode: m, bus, cursor: { origin: t, beat: 0 } }; pass(t);
    }
    function tick() {
        try {
            if (phase !== 'running') return;
            const now = ctx.currentTime;
            for (let i = retired.length - 1; i >= 0; i--) if (retired[i].at <= now) { retired[i].bus.disconnect(); retired.splice(i, 1); }
            pass(now);
        } catch { /* Provider faults cannot interrupt the game. */ }
    }
    return {
        unlock() {
            try {
                if (phase === 'running') return Promise.resolve(true);
                if (phase === 'failed') return Promise.resolve(false);
                if (phase === 'unlocking') return pending;
                phase = 'unlocking';
                ctx = new Ctor();
                master = ctx.createGain(); master.gain.value = volume;
                const compressor = ctx.createDynamicsCompressor();
                analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
                sfxBus = ctx.createGain();
                noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
                const samples = noise.getChannelData(0); let seed = 2026;
                for (let i = 0; i < samples.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; samples[i] = seed / 2147483648 - 1; }
                master.connect(compressor); compressor.connect(analyser); analyser.connect(ctx.destination); sfxBus.connect(master);
                const resumed = ctx.resume();
                pending = new Promise<boolean>(resolve => {
                    let settled = false;
                    const finish = (ok: boolean) => {
                        if (settled) return;
                        settled = true;
                        try {
                            phase = ok ? 'running' : 'failed';
                            if (ok) { win.setInterval(tick, TICK_MS); if (mode) startTrack(mode); }
                        } catch { phase = 'failed'; ok = false; }
                        resolve(ok);
                    };
                    const timeout = win.setTimeout(() => { try { finish(ctx.state === 'running'); } catch { finish(false); } }, UNLOCK_TIMEOUT_MS);
                    resumed.then(() => { try { win.clearTimeout(timeout); finish(ctx.state === 'running'); } catch { finish(false); } }, () => { try { win.clearTimeout(timeout); } catch { /* Ignore cleanup failure. */ } finish(false); });
                });
                return pending;
            } catch { phase = 'failed'; return Promise.resolve(false); }
        },
        setMusic(m) { try { if (!MUSIC_MODES.includes(m)) return; mode = m; if (phase === 'running') startTrack(m); } catch { /* Silent provider fault. */ } },
        setVolume(v) { try { if (!Number.isFinite(v)) return; volume = Math.min(1, Math.max(0, v)); if (phase === 'running') { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(volume, t + VOLUME_RAMP_S); } } catch { /* Silent provider fault. */ } },
        playSfx(kind) {
            try {
                if (phase !== 'running' || !Object.prototype.hasOwnProperty.call(SFX, kind)) return;
                const t = ctx.currentTime;
                for (const s of SFX[kind]) {
                    const start = t + s.at, stop = start + s.dur, node = source(s.wave, s.from, start), env = ctx.createGain();
                    if (s.wave !== 'noise') (node as OscillatorNode).frequency.linearRampToValueAtTime(s.to, stop);
                    env.gain.setValueAtTime(0, start); env.gain.linearRampToValueAtTime(s.gain, start + Math.min(0.01, s.dur / 4)); env.gain.linearRampToValueAtTime(0, stop);
                    node.connect(env); env.connect(sfxBus); node.start(start); node.stop(stop);
                }
            } catch { /* Silent provider fault. */ }
        },
        available() { try { return phase !== 'failed'; } catch { return false; } },
        outputLevel() { try { if (phase !== 'running' || volume <= 0) return 0; const samples = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(samples); const rms = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length); return Number.isNaN(rms) ? 0 : Math.min(1, Math.max(0, rms)); } catch { return 0; } },
    };
}
