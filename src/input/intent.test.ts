import { keyToDirection, clientToArena, isFormControlTarget } from './intent';
import { fitViewport } from '../render/viewport';
import { DEFAULT_ARENA as A } from '../game';
// T06
test("input: keyToDirection maps arrows and WASD in both cases", async () => {
    for (const [keys, d] of [[['ArrowUp', 'w', 'W'], 'up'], [['ArrowDown', 's', 'S'], 'down'], [['ArrowLeft', 'a', 'A'], 'left'], [['ArrowRight', 'd', 'D'], 'right']] as const)
        for (const key of keys)
            expect(keyToDirection(key)).toBe(d);
    for (const key of ['', 'Up', 'Enter', 'x', ' ', 'Escape'])
        expect(keyToDirection(key)).toBeNull();
});
// T07
test("input: clientToArena inverts the viewport transform", async () => {
    for (const v of [fitViewport(480, 800, 1, A), fitViewport(1440, 900, 2, A)])
        for (const [x, y] of [[0, 0], [1600, 1000], [800, 500], [123.4, 567.8]]) {
            const p = clientToArena(10 + v.offsetX + x * v.scale, 20 + v.offsetY + y * v.scale, { left: 10, top: 20 }, v);
            expect(p.x).toBeCloseTo(x, 9);
            expect(p.y).toBeCloseTo(y, 9);
        }
});
// T08
test("input: clientToArena maps letterbox margins outside the arena", async () => {
    expect(clientToArena(50, 100, { left: 0, top: 0 }, fitViewport(480, 800, 1, A)).y).toBeLessThan(0);
    for (const tag of ['input', 'button', 'summary', 'select', 'textarea'])
        expect(isFormControlTarget(document.createElement(tag))).toBe(true);
    const dialog = document.createElement('div'), child = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.append(child);
    expect(isFormControlTarget(child)).toBe(true);
    expect(isFormControlTarget(document.createElement('canvas'))).toBe(false);
    expect(isFormControlTarget(document.body)).toBe(false);
});
