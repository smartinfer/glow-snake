import type { Arena } from '../game';
import { FENCE_COLOR } from './palette';
export default function background(ctx: CanvasRenderingContext2D, arena: Arena, now: number, motion: number) {
    const { width: w, height: h } = arena;
    ctx.save();
    const nebula = ctx.createRadialGradient(w * 0.65, h * 0.4, 10, w * 0.65, h * 0.4, w * 0.7);
    nebula.addColorStop(0, '#282453');
    nebula.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);
    for (let layer = 1; layer <= 3; layer++) {
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.2 + layer * 0.18;
        for (let i = 0; i < 45; i++) {
            const x = (i * 137.7 + layer * 311 + now * 0.003 * layer * motion) % w, y = (i * 83.3 + layer * 71 + now * 0.001 * layer * motion) % h;
            ctx.fillRect(x, y, layer * 0.7, layer * 0.7);
        }
    }
    ctx.strokeStyle = FENCE_COLOR;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.07 + 0.025 * Math.sin(now / 900 * motion);
    ctx.beginPath();
    for (let row = 0; row < h / 60; row++)
        for (let col = 0; col < w / 70; col++) {
            const x = col * 70 + (row % 2) * 35, y = row * 60;
            for (let k = 0; k < 6; k++) {
                const a = Math.PI / 3 * k;
                const px = x + 40 * Math.cos(a), py = y + 40 * Math.sin(a);
                if (k === 0)
                    ctx.moveTo(px, py);
                else
                    ctx.lineTo(px, py);
            }
            ctx.closePath();
        }
    ctx.stroke();
    ctx.restore();
}
