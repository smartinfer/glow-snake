import { directionAngle, type Direction, type PlayerIntent, type Vec } from '../game';
import type { Viewport } from '../render/viewport';
import { clientToArena, isFormControlTarget, keyToDirection } from './intent';
export type InputController = {
    read(): PlayerIntent;
    dispose(): void;
};
export function createInputController(canvas: HTMLCanvasElement, getView: () => Viewport): InputController {
    let lastDevice: 'none' | 'pointer' | 'keys' = 'none', pointerTarget: Vec = { x: 0, y: 0 }, held: Direction[] = [];
    const win = canvas.ownerDocument.defaultView!;
    const pointer = (e: MouseEvent) => { const p = clientToArena(e.clientX, e.clientY, canvas.getBoundingClientRect(), getView()); if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
        pointerTarget = p;
        lastDevice = 'pointer';
    } };
    const down = (e: KeyboardEvent) => { if (isFormControlTarget(e.target))
        return; const d = keyToDirection(e.key); if (d) {
        held = held.filter(k => k !== d);
        held.push(d);
        lastDevice = 'keys';
        e.preventDefault();
    } };
    const up = (e: KeyboardEvent) => { const d = keyToDirection(e.key); held = held.filter(k => k !== d); };
    const blur = () => { held = []; };
    canvas.addEventListener('pointermove', pointer);
    canvas.addEventListener('pointerdown', pointer);
    win.addEventListener('keydown', down);
    win.addEventListener('keyup', up);
    win.addEventListener('blur', blur);
    return { read: () => lastDevice === 'pointer' ? { kind: 'pointer', target: pointerTarget } : lastDevice === 'keys' && held.length ? { kind: 'heading', angle: directionAngle(held[held.length - 1]) } : { kind: 'none' }, dispose() { canvas.removeEventListener('pointermove', pointer); canvas.removeEventListener('pointerdown', pointer); win.removeEventListener('keydown', down); win.removeEventListener('keyup', up); win.removeEventListener('blur', blur); } };
}
