import { SNAKE_RADIUS, type Snake } from '../game';
import { SNAKE_COLORS, EYE_WHITE, PUPIL, SHIELD_COLOR, BLINK_MS, BLINK_OFFSET_MS, BLINK_PERIOD_MS } from './palette';
export default function drawSnake(ctx: CanvasRenderingContext2D, snake: Snake, now: number, protectedPlayer: boolean) {
    const head = snake.points[0], r = SNAKE_RADIUS, c = Math.cos(snake.heading), s = Math.sin(snake.heading);
    ctx.save();
    ctx.globalAlpha = protectedPlayer ? 0.65 : 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = SNAKE_COLORS[snake.id];
    for (let i = snake.points.length - 1; i > 0; i--) {
        ctx.lineWidth = r * 2 * (1 - 0.7 * i / snake.points.length);
        ctx.beginPath();
        ctx.moveTo(snake.points[i].x, snake.points[i].y);
        ctx.lineTo(snake.points[i - 1].x, snake.points[i - 1].y);
        ctx.stroke();
    }
    ctx.fillStyle = SNAKE_COLORS[snake.id];
    ctx.beginPath();
    ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    for (const side of [-1, 1]) {
        const x = head.x + c * 2 - s * side * 3.6, y = head.y + s * 2 + c * side * 3.6;
        if ((now + BLINK_OFFSET_MS[snake.id]) % BLINK_PERIOD_MS < BLINK_MS) {
            ctx.strokeStyle = PUPIL;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - c * 2, y - s * 2);
            ctx.lineTo(x + c * 2, y + s * 2);
            ctx.stroke();
        }
        else {
            ctx.fillStyle = EYE_WHITE;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = PUPIL;
            ctx.beginPath();
            ctx.arc(x + c, y + s, 1.4, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    if (protectedPlayer) {
        ctx.strokeStyle = SHIELD_COLOR;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(head.x, head.y, r * 2.4, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}
