import { STEP_DT } from '../game';
export const MAX_CATCHUP_STEPS = 5;
export const STEP_EPSILON = 1e-6;
export type FrameSource = {
    raf: (cb: (nowMs: number) => void) => number;
    cancel: (id: number) => void;
};
export function planSteps(accumulator: number, elapsedMs: number, stepDt: number, maxSteps: number) {
    if (!Number.isFinite(stepDt) || stepDt <= 0)
        return { steps: 0, accumulator: 0 };
    const total = (Number.isFinite(accumulator) && accumulator > 0 ? accumulator : 0) + (Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs / 1000 : 0);
    const cap = Number.isFinite(maxSteps) ? Math.max(0, Math.floor(maxSteps)) : 0;
    const steps = Math.floor(total / stepDt + STEP_EPSILON);
    return steps > cap ? { steps: cap, accumulator: 0 } : { steps, accumulator: Math.max(0, total - steps * stepDt) };
}
export function startLoop(opts: FrameSource & {
    onStep: (dt: number) => void;
    onFrame: (nowMs: number) => void;
}): () => void {
    let last: number | undefined, acc = 0, stopped = false, id: number;
    const frame = (now: number) => {
        if (stopped)
            return;
        const plan = planSteps(acc, last === undefined ? 0 : now - last, STEP_DT, MAX_CATCHUP_STEPS);
        acc = plan.accumulator;
        last = now;
        for (let i = 0; i < plan.steps; i++)
            opts.onStep(STEP_DT);
        opts.onFrame(now);
        if (!stopped)
            id = opts.raf(frame);
    };
    id = opts.raf(frame);
    return () => { if (!stopped) {
        stopped = true;
        opts.cancel(id);
    } };
}
