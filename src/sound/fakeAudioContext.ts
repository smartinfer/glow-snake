export type ParamEvent = { op: 'value' | 'set' | 'linear' | 'cancel'; value?: number; time?: number };
export class FakeParam {
    private v = 1;
    readonly events: ParamEvent[] = [];
    get value() { return this.v; }
    set value(v: number) { this.v = v; this.events.push({ op: 'value', value: v }); }
    setValueAtTime(v: number, t: number): this { this.v = v; this.events.push({ op: 'set', value: v, time: t }); return this; }
    linearRampToValueAtTime(v: number, t: number): this { this.v = v; this.events.push({ op: 'linear', value: v, time: t }); return this; }
    cancelScheduledValues(t: number): this { this.events.push({ op: 'cancel', time: t }); return this; }
}
export class FakeNode {
    readonly outputs: FakeNode[] = []; disconnected = false;
    constructor(readonly kind: 'gain' | 'oscillator' | 'bufferSource' | 'compressor' | 'analyser' | 'destination') {}
    connect<T extends FakeNode>(n: T): T { this.outputs.push(n); return n; }
    disconnect(): void { this.disconnected = true; }
}
export class FakeGain extends FakeNode { gain = new FakeParam(); constructor() { super('gain'); } }
export class FakeOscillator extends FakeNode { type = 'sine'; frequency = new FakeParam(); startedAt?: number; stoppedAt?: number; constructor() { super('oscillator'); } start(t: number) { this.startedAt = t; } stop(t: number) { this.stoppedAt = t; } }
export class FakeBufferSource extends FakeNode { buffer: unknown; startedAt?: number; stoppedAt?: number; constructor() { super('bufferSource'); } start(t: number) { this.startedAt = t; } stop(t: number) { this.stoppedAt = t; } }
export class FakeAnalyser extends FakeNode { fftSize = 2048; level = 0; constructor() { super('analyser'); } getFloatTimeDomainData(a: Float32Array): void { a.fill(this.level); } }
export type ResumeBehaviour = 'resolve' | 'reject' | 'never' | 'stay-suspended';
export class FakeAudioContext {
    static readonly instances: FakeAudioContext[] = [];
    static behaviour = { resume: 'resolve' as ResumeBehaviour, throwOnConstruct: false };
    static reset(): void { this.instances.length = 0; this.behaviour = { resume: 'resolve', throwOnConstruct: false }; }
    state: 'suspended' | 'running' = 'suspended'; currentTime = 0; readonly sampleRate = 48000;
    readonly destination = new FakeNode('destination'); readonly nodes: FakeNode[] = []; resumeCalls = 0;
    readonly buffers: { channels: number; length: number; rate: number; getChannelData(c: number): Float32Array }[] = [];
    constructor(private behaviour = FakeAudioContext.behaviour) { if (behaviour.throwOnConstruct) throw new Error('construction failed'); FakeAudioContext.instances.push(this); }
    resume(): Promise<void> { this.resumeCalls++; if (this.behaviour.resume === 'reject') return Promise.reject(new Error('blocked')); if (this.behaviour.resume === 'never') return new Promise(() => {}); if (this.behaviour.resume === 'resolve') this.state = 'running'; return Promise.resolve(); }
    private add<T extends FakeNode>(node: T): T { this.nodes.push(node); return node; }
    createGain() { return this.add(new FakeGain()); }
    createOscillator() { return this.add(new FakeOscillator()); }
    createBufferSource() { return this.add(new FakeBufferSource()); }
    createDynamicsCompressor() { return this.add(new FakeNode('compressor')); }
    createAnalyser() { return this.add(new FakeAnalyser()); }
    createBuffer(channels: number, length: number, rate: number) { const data = Array.from({ length: channels }, () => new Float32Array(length)); const buffer = { channels, length, rate, getChannelData: (c: number) => data[c] }; this.buffers.push(buffer); return buffer; }
}
export function fakeAudioWindow(options: { ctor?: 'standard' | 'webkit' | 'none'; resume?: ResumeBehaviour; throwOnConstruct?: boolean } = {}) {
    const contexts: FakeAudioContext[] = []; let time = 0;
    type Timer = { fn: () => void; ms: number; cleared: boolean };
    const intervals: Timer[] = [], timeouts: Timer[] = [];
    const timers = { intervals, timeouts, runIntervals() { intervals.filter(t => !t.cleared).forEach(t => t.fn()); }, runTimeouts() { timeouts.filter(t => !t.cleared).forEach(t => { t.cleared = true; t.fn(); }); } };
    class Context extends FakeAudioContext { constructor() { super({ resume: options.resume ?? 'resolve', throwOnConstruct: options.throwOnConstruct ?? false }); this.currentTime = time; contexts.push(this); } }
    const host = { setInterval(fn: () => void, ms: number) { intervals.push({ fn, ms, cleared: false }); return intervals.length; }, setTimeout(fn: () => void, ms: number) { timeouts.push({ fn, ms, cleared: false }); return timeouts.length; }, clearTimeout(id: number) { if (timeouts[id - 1]) timeouts[id - 1].cleared = true; } };
    if (options.ctor !== 'none') Object.assign(host, { [options.ctor === 'webkit' ? 'webkitAudioContext' : 'AudioContext']: Context });
    return { win: host as unknown as Window, contexts, timers, setTime(seconds: number) { time = seconds; contexts.forEach(c => { c.currentTime = seconds; }); } };
}
export function graphOf(ctx: FakeAudioContext): { master: FakeGain; compressor: FakeNode; analyser: FakeAnalyser; sfxBus: FakeGain } { return { master: ctx.nodes[0] as FakeGain, compressor: ctx.nodes[1], analyser: ctx.nodes[2] as FakeAnalyser, sfxBus: ctx.nodes[3] as FakeGain }; }
export function sourcesOf(ctx: FakeAudioContext): (FakeOscillator | FakeBufferSource)[] { return ctx.nodes.filter((n): n is FakeOscillator | FakeBufferSource => n instanceof FakeOscillator || n instanceof FakeBufferSource); }
export function busOf(source: FakeNode): FakeGain | undefined { return source.outputs[0]?.outputs[0] as FakeGain | undefined; }
