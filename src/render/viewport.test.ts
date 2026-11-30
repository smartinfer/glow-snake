import { fitViewport, arenaTransform } from './viewport';
import { DEFAULT_ARENA as A } from '../game';
// T14
test("viewport: fitViewport keeps the whole arena visible at 480×800 and 1440×900", async () => {
    expect(fitViewport(480, 800, 1, A)).toEqual({ scale: .3, offsetX: 0, offsetY: 250, pixelWidth: 480, pixelHeight: 800, dpr: 1 });
    const v = fitViewport(1440, 900, 2, A);
    expect(v).toEqual({ scale: .9, offsetX: 0, offsetY: 0, pixelWidth: 2880, pixelHeight: 1800, dpr: 2 });
    expect(arenaTransform(v)).toEqual([1.8, 0, 0, 1.8, 0, 0]);
});
// T15
test("viewport: largest uniform scale, centred, for any positive size", async () => {
    for (const w of [1, 37, 320, 640, 1000, 1601, 4000])
        for (const h of [1, 37, 320, 640, 1000, 1601, 4000])
            for (const d of [.5, 1, 1.5, 2, 3]) {
                const v = fitViewport(w, h, d, A);
                expect(v.scale).toBeGreaterThan(0);
                expect(1600 * v.scale).toBeLessThanOrEqual(w + 1e-9);
                expect(1000 * v.scale).toBeLessThanOrEqual(h + 1e-9);
                expect(Math.min(Math.abs(1600 * v.scale - w), Math.abs(1000 * v.scale - h))).toBeLessThan(1e-9);
                expect(v.offsetX).toBeCloseTo((w - 1600 * v.scale) / 2, 9);
                expect(v.offsetY).toBeCloseTo((h - 1000 * v.scale) / 2, 9);
                expect(v.offsetX).toBeGreaterThanOrEqual(-1e-9);
                expect(v.offsetY).toBeGreaterThanOrEqual(-1e-9);
                expect(v.dpr).toBe(Math.min(2, d));
                expect(v.pixelWidth).toBe(Math.max(1, Math.round(w * v.dpr)));
                expect(v.pixelHeight).toBe(Math.max(1, Math.round(h * v.dpr)));
            }
});
// T16
test("viewport: invalid sizes and dpr are clamped", async () => {
    for (const n of [0, -10, NaN, Infinity]) {
        expect(fitViewport(n, 800, 1, A)).toEqual(fitViewport(1, 800, 1, A));
        expect(fitViewport(480, n, 1, A)).toEqual(fitViewport(480, 1, 1, A));
    }
    for (const d of [0, -1, NaN])
        expect(fitViewport(1, 1, d, A).dpr).toBe(1);
    expect(fitViewport(1, 1, 3, A).dpr).toBe(2);
    expect(fitViewport(NaN, NaN, NaN, A).scale).toBeGreaterThan(0);
});
