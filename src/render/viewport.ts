import type { Arena } from '../game';
export const MAX_DPR = 2;
export type Viewport = {
    scale: number;
    offsetX: number;
    offsetY: number;
    pixelWidth: number;
    pixelHeight: number;
    dpr: number;
};
export function fitViewport(cssWidth: number, cssHeight: number, dpr: number, arena: Arena): Viewport {
    const w = Number.isFinite(cssWidth) && cssWidth > 0 ? cssWidth : 1;
    const h = Number.isFinite(cssHeight) && cssHeight > 0 ? cssHeight : 1;
    const d = Number.isFinite(dpr) && dpr > 0 ? Math.min(MAX_DPR, dpr) : 1;
    const scale = Math.min(w / arena.width, h / arena.height);
    return { scale, offsetX: (w - arena.width * scale) / 2, offsetY: (h - arena.height * scale) / 2, pixelWidth: Math.max(1, Math.round(w * d)), pixelHeight: Math.max(1, Math.round(h * d)), dpr: d };
}
export function arenaTransform(v: Viewport): [
    number,
    number,
    number,
    number,
    number,
    number
] { return [v.dpr * v.scale, 0, 0, v.dpr * v.scale, v.dpr * v.offsetX, v.dpr * v.offsetY]; }
