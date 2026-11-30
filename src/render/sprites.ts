import { FOOD_COLOR } from './palette';
import type { RendererOptions } from './renderer';
export default function glowSprite(canvas: HTMLCanvasElement, factory?: RendererOptions['createCanvas']): CanvasImageSource | null {
    try {
        const make = factory ?? ((w: number, h: number) => { const c = canvas.ownerDocument.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); return ctx ? { canvas: c, ctx } : null; });
        const result = make(64, 64);
        if (!result)
            return null;
        const g = result.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, FOOD_COLOR);
        g.addColorStop(1, 'transparent');
        result.ctx.fillStyle = g;
        result.ctx.fillRect(0, 0, 64, 64);
        return result.canvas;
    }
    catch {
        return null;
    }
}
