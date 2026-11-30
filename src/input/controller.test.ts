import { createInputController } from './controller';
import { fitViewport } from '../render/viewport';
import { DEFAULT_ARENA } from '../game';
const setups: (() => void)[] = [];
afterEach(() => { setups.splice(0).forEach(f => f()); vi.restoreAllMocks(); document.body.innerHTML = ''; });
function setup() { const canvas = document.createElement('canvas'); document.body.append(canvas); const c = createInputController(canvas, () => fitViewport(800, 500, 1, DEFAULT_ARENA)); setups.push(c.dispose); return { canvas, c }; }
function key(el: EventTarget, k: string, type = 'keydown') { const e = new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }); el.dispatchEvent(e); return e; }
function pointer(el: EventTarget, x = 200, y = 100, type = 'pointermove') { el.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true })); }
// T09
test("controller: pointer moves give an arena-coordinate pointer intent", async () => {
    const { canvas, c } = setup();
    pointer(canvas);
    expect(c.read()).toEqual({ kind: 'pointer', target: { x: 400, y: 200 } });
    pointer(canvas, 100, 50, 'pointerdown');
    expect(c.read()).toEqual({ kind: 'pointer', target: { x: 200, y: 100 } });
    const e = new MouseEvent('pointermove');
    Object.defineProperty(e, 'clientX', { value: NaN });
    canvas.dispatchEvent(e);
    expect(c.read()).toEqual({ kind: 'pointer', target: { x: 200, y: 100 } });
});
// T10
test("controller: Arrow and WASD give screen headings; Up is the top", async () => {
    const { canvas, c } = setup();
    for (const [k, angle] of [['ArrowUp', -Math.PI / 2], ['D', 0], ['s', Math.PI / 2], ['ArrowLeft', Math.PI]] as const) {
        expect(key(canvas, k).defaultPrevented).toBe(true);
        expect(c.read()).toEqual({ kind: 'heading', angle });
    }
});
// T11
test("controller: the most recent device and most recent held key win", async () => {
    const { canvas, c } = setup();
    key(canvas, 'ArrowUp');
    key(canvas, 'ArrowLeft');
    expect(c.read()).toEqual({ kind: 'heading', angle: Math.PI });
    key(canvas, 'ArrowLeft', 'keyup');
    expect(c.read()).toEqual({ kind: 'heading', angle: -Math.PI / 2 });
    pointer(canvas);
    expect(c.read().kind).toBe('pointer');
    key(canvas, 'ArrowDown');
    expect(c.read()).toEqual({ kind: 'heading', angle: Math.PI / 2 });
});
// T12
test("controller: keys on form controls never steer and keep their default", async () => {
    const { canvas, c } = setup();
    pointer(canvas);
    const before = c.read();
    for (const type of ['radio', 'range', 'button']) {
        const el = document.createElement(type === 'button' ? 'button' : 'input');
        el.setAttribute('type', type);
        document.body.append(el);
        el.focus();
        for (const k of ['ArrowUp', 'ArrowRight', 'w']) {
            expect(key(el, k).defaultPrevented).toBe(false);
            expect(c.read()).toEqual(before);
        }
    }
    for (const k of ['ArrowUp', 'ArrowRight', 'w'])
        expect(key(canvas, k).defaultPrevented).toBe(true);
});
// T13
test("controller: releasing keys keeps the heading, blur clears held keys, dispose detaches", async () => {
    const { canvas, c } = setup();
    const cr = vi.spyOn(canvas, 'removeEventListener'), wr = vi.spyOn(window, 'removeEventListener');
    key(canvas, 'w');
    key(canvas, 'w', 'keyup');
    expect(c.read()).toEqual({ kind: 'none' });
    key(canvas, 'w');
    key(canvas, 'd');
    window.dispatchEvent(new Event('blur'));
    expect(c.read()).toEqual({ kind: 'none' });
    c.dispose();
    pointer(canvas);
    key(canvas, 'w');
    expect(c.read()).toEqual({ kind: 'none' });
    expect(cr.mock.calls.map(x => x[0])).toEqual(['pointermove', 'pointerdown']);
    expect(wr.mock.calls.map(x => x[0])).toEqual(['keydown', 'keyup', 'blur']);
});
