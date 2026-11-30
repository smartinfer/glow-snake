import { createGame, start, restart, step, layoutSnake, START_LENGTH, PLAYER_SPEED, STEP_DT, type GameState, type PlayerIntent, type GameEvent } from './game';
import type { SessionCore } from './app/session';
import type { RendererFactory } from './render/renderer';
import type { Viewport } from './render/viewport';
export function fakeFrames() {
    let id = 0, now = 0;
    const pending = new Map<number, (now: number) => void>(), cancelled: number[] = [], callbacks: ((now: number) => void)[] = [];
    const frame = (time: number) => { now = time; const entry = pending.entries().next().value; if (entry) {
        pending.delete(entry[0]);
        entry[1](time);
    } };
    return { raf(cb: (now: number) => void) { callbacks.push(cb); pending.set(++id, cb); return id; }, cancel(n: number) { cancelled.push(n); pending.delete(n); }, frame, prime: () => frame(0), advance(n: number) { for (let i = 0; i < n; i++)
            frame(now + 1000 / 120); }, cancelled, callbacks };
}
export function scriptedCore(plan: (s: GameState, k: number) => GameState) {
    let k = 0;
    const calls: {
        intent: PlayerIntent;
        dt: number;
    }[] = [];
    const core: SessionCore = { createGame, start, restart, step(s, intent, dt) { calls.push({ intent, dt }); return step(plan(s, k++), intent, dt); } };
    return { ...core, calls };
}
export function pinWorld(s: GameState): GameState {
    return { ...s, opponents: [layoutSnake('opp-1', { x: 300, y: 150 }, 0, START_LENGTH), layoutSnake('opp-2', { x: 1300, y: 150 }, 0, START_LENGTH), layoutSnake('opp-3', { x: 300, y: 850 }, 0, START_LENGTH)], food: s.food.map(() => ({ x: 1500, y: 900 })) };
}
export function pellet(s: GameState): GameState { const p = s.player.points[0]; return { ...s, food: [{ x: p.x + Math.cos(s.player.heading), y: p.y + Math.sin(s.player.heading) }, ...s.food.slice(1)] }; }
export function collision(s: GameState): GameState {
    const p = s.player.points[0], at = { x: p.x + PLAYER_SPEED * STEP_DT * Math.cos(s.player.heading), y: p.y + PLAYER_SPEED * STEP_DT * Math.sin(s.player.heading) };
    return { ...s, opponents: [layoutSnake('opp-1', at, s.player.heading + Math.PI / 2, START_LENGTH), s.opponents[1], s.opponents[2]] };
}
export function wall(s: GameState): GameState { return { ...s, player: layoutSnake('player', { x: 9, y: 500 }, Math.PI, START_LENGTH) }; }
export function recordingRenderer() {
    const resizes: Viewport[] = [], events: GameEvent[][] = [], draws: {
        state: GameState;
        now: number;
    }[] = [];
    const order: string[] = [];
    const factory: RendererFactory = () => ({ resize(v) { resizes.push(v); }, onEvents(e) { order.push('events'); events.push(e); }, draw(state, now) { order.push('draw'); draws.push({ state, now }); }, liveParticles: () => 0 });
    return { factory, resizes, events, draws, order };
}
export function recordingContext() {
    type Style = {
        fillStyle: unknown;
        strokeStyle: unknown;
        globalAlpha: number;
        globalCompositeOperation: string;
        lineWidth: number;
        lineCap: string;
        lineJoin: string;
        transform: number[];
    };
    type Call = Style & {
        op: string;
        args: unknown[];
    };
    const calls: Call[] = [], stack: Style[] = [];
    const obj: Record<string, unknown> = { fillStyle: '', strokeStyle: '', globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', transform: [1, 0, 0, 1, 0, 0] };
    const snapshot = (): Style => ({ fillStyle: obj.fillStyle, strokeStyle: obj.strokeStyle, globalAlpha: obj.globalAlpha as number, globalCompositeOperation: obj.globalCompositeOperation as string, lineWidth: obj.lineWidth as number, lineCap: obj.lineCap as string, lineJoin: obj.lineJoin as string, transform: [...obj.transform as number[]] });
    for (const op of ['save', 'restore', 'setTransform', 'fillRect', 'strokeRect', 'clearRect', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'arc', 'ellipse', 'fill', 'stroke', 'drawImage', 'createRadialGradient', 'createLinearGradient'])
        obj[op] = (...args: unknown[]) => {
            if (op === 'setTransform')
                obj.transform = args;
            calls.push({ op, args, ...snapshot() });
            if (op === 'save')
                stack.push(snapshot());
            if (op === 'restore')
                Object.assign(obj, stack.pop());
            if (op.startsWith('create'))
                return { addColorStop(...stops: unknown[]) { calls.push({ op: 'addColorStop', args: stops, ...snapshot() }); } };
        };
    const ctx = obj as unknown as CanvasRenderingContext2D;
    const canvas = { width: 1600, height: 1000, getContext: () => ctx } as unknown as HTMLCanvasElement;
    return { ctx, canvas, calls };
}
