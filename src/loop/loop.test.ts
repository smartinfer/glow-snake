import { planSteps, startLoop } from './loop';
import { STEP_DT } from '../game';
import { fakeFrames } from '../testkit';
// T01
test("loop: planSteps converts elapsed time into whole fixed steps", async () => {
    expect(planSteps(0, 1000 / 120, STEP_DT, 5)).toEqual({ steps: 1, accumulator: 0 });
    for (const [a, e, n] of [[0, 20, 2], [.005, 5, 1]]) {
        const r = planSteps(a, e, STEP_DT, 5);
        expect(r.steps).toBe(n);
        expect(r.accumulator).toBeCloseTo(a + e / 1000 - n * STEP_DT, 9);
    }
    for (let i = 0; i < 100; i++) {
        const a = i / 100000, e = i / 10, r = planSteps(a, e, STEP_DT, 5);
        expect(r.steps * STEP_DT + r.accumulator).toBeCloseTo(a + e / 1000, 9);
    }
});
// T02
test("loop: planSteps caps catch-up at 5 steps and drops the leftover", async () => {
    for (const e of [5000 / 120, 6000 / 120, 1000]) {
        const r = planSteps(0, e, STEP_DT, 5);
        expect(r.steps).toBe(5);
        expect(r.accumulator).toBeLessThan(1e-9);
    }
    expect(planSteps(0, 1000, STEP_DT, 5.9)).toEqual({ steps: 5, accumulator: 0 });
});
// T03
test("loop: planSteps treats invalid input as no time", async () => {
    for (const e of [NaN, -5, Infinity])
        expect(planSteps(.004, e, STEP_DT, 5)).toEqual({ steps: 0, accumulator: .004 });
    expect(planSteps(NaN, 0, STEP_DT, 5)).toEqual({ steps: 0, accumulator: 0 });
    for (const dt of [0, NaN, -1])
        expect(planSteps(0, 20, dt, 5)).toEqual({ steps: 0, accumulator: 0 });
    for (const max of [-1, NaN])
        expect(planSteps(0, 20, STEP_DT, max).steps).toBe(0);
});
// T04
test("loop: startLoop runs steps then one frame per animation frame and stops cleanly", async () => {
    const f = fakeFrames(), calls: unknown[] = [];
    const stop = startLoop({ ...f, onStep: dt => calls.push(['step', dt]), onFrame: t => calls.push(['frame', t]) });
    f.prime();
    expect(calls).toEqual([['frame', 0]]);
    f.frame(25);
    expect(calls.slice(1)).toEqual([['step', STEP_DT], ['step', STEP_DT], ['step', STEP_DT], ['frame', 25]]);
    const stale = f.callbacks.at(-1)!;
    stop();
    expect(f.cancelled).toHaveLength(1);
    stale(50);
    stop();
    expect(calls).toHaveLength(5);
    expect(f.cancelled).toHaveLength(1);
});
// T05
test("loop: a 10-second gap advances at most 5 steps", async () => {
    const f = fakeFrames(), step = vi.fn();
    const stop = startLoop({ ...f, onStep: step, onFrame: () => { } });
    f.prime();
    f.frame(10000);
    expect(step.mock.calls).toEqual(Array.from({ length: 5 }, () => [STEP_DT]));
    f.advance(1);
    expect(step).toHaveBeenCalledTimes(6);
    stop();
});
