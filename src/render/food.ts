import { FOOD_RADIUS, type Vec } from '../game';
import { FOOD_COLOR } from './palette';
export default function drawFood(ctx: CanvasRenderingContext2D, food: Vec[], sprite: CanvasImageSource | null, now: number, radius: number) {
    food.forEach((p, i) => {
        const r = radius + 2 * Math.sin(now / 300 + i);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = FOOD_COLOR;
        if (sprite)
            ctx.drawImage(sprite, p.x - r, p.y - r, 2 * r, 2 * r);
        else {
            ctx.globalAlpha = 0.2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        ctx.fillStyle = FOOD_COLOR;
        ctx.beginPath();
        ctx.arc(p.x, p.y, FOOD_RADIUS, 0, Math.PI * 2);
        ctx.fill();
    });
}
