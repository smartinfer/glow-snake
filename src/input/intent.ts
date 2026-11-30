import type { Direction, Vec } from '../game';
import type { Viewport } from '../render/viewport';
export function keyToDirection(key: string): Direction | null {
    switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W': return 'up';
        case 'ArrowDown':
        case 's':
        case 'S': return 'down';
        case 'ArrowLeft':
        case 'a':
        case 'A': return 'left';
        case 'ArrowRight':
        case 'd':
        case 'D': return 'right';
        default: return null;
    }
}
export function clientToArena(clientX: number, clientY: number, rect: {
    left: number;
    top: number;
}, view: Viewport): Vec { return { x: (clientX - rect.left - view.offsetX) / view.scale, y: (clientY - rect.top - view.offsetY) / view.scale }; }
export function isFormControlTarget(target: EventTarget | null): boolean { return target instanceof Element && (target.matches('input, select, textarea, button, summary, [contenteditable="true"]') || !!target.closest('[role="dialog"]')); }
