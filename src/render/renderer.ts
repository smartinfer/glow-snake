import { DEFAULT_ARENA, isProtected, type GameState, type GameEvent } from '../game';
import { arenaTransform, fitViewport, type Viewport } from './viewport';
import { createParticles, emit, updateParticles, liveCount, PARTICLE_CAPACITY, PARTICLE_LIFE } from './particles';
import { SPACE_COLOR, FENCE_COLOR, FOOD_COLOR, SHIELD_COLOR, SNAKE_COLORS } from './palette';
import glowSprite from './sprites';
import background from './background';
import drawSnake from './snakes';
import drawFood from './food';
export const BURST = { FoodEaten: 16, ExtraLife: 24, LifeLost: 40, PlayerRespawned: 24, OpponentRespawned: 20, GameOver: 0 } as const;
export const REDUCED_MOTION_FACTOR = 0.3;
export const AMBIENT_PER_SECOND = 10;
export const FOOD_GLOW_RADIUS = 18;
export type Renderer = {
    resize(view: Viewport): void;
    onEvents(events: GameEvent[]): void;
    draw(state: GameState, nowMs: number): void;
    liveParticles(): number;
};
export type RendererOptions = {
    reducedMotion: boolean;
    createCanvas?: (w: number, h: number) => {
        canvas: CanvasImageSource;
        ctx: CanvasRenderingContext2D;
    } | null;
};
export type RendererFactory = (canvas: HTMLCanvasElement, opts: RendererOptions) => Renderer | null;
export const createRenderer: RendererFactory = (canvas, opts) => {
    let ctx: CanvasRenderingContext2D | null;
    try {
        ctx = canvas.getContext('2d');
    }
    catch {
        return null;
    }
    if (!ctx)
        return null;
    const c = ctx, sprite = glowSprite(canvas, opts.createCanvas), pool = createParticles(PARTICLE_CAPACITY), motion = opts.reducedMotion ? REDUCED_MOTION_FACTOR : 1;
    let view = fitViewport(canvas.width || 1, canvas.height || 1, 1, DEFAULT_ARENA), lastNow: number | undefined, lastPlayerHead = { x: DEFAULT_ARENA.width / 2, y: DEFAULT_ARENA.height / 2 }, ambient = 0, mote = 0;
    return {
        resize(v) { view = v; },
        onEvents(events) {
            for (const e of events) {
                const n = Math.ceil(BURST[e.type] * motion);
                switch (e.type) {
                    case 'FoodEaten':
                        emit(pool, e.pos, SNAKE_COLORS[e.snakeId], n, 120);
                        break;
                    case 'ExtraLife':
                        emit(pool, lastPlayerHead, FOOD_COLOR, n, 120);
                        break;
                    case 'LifeLost':
                        emit(pool, e.pos, SNAKE_COLORS.player, n, 120);
                        break;
                    case 'PlayerRespawned':
                        emit(pool, e.pos, SHIELD_COLOR, n, 120);
                        break;
                    case 'OpponentRespawned':
                        emit(pool, e.to, SNAKE_COLORS[e.id], n, 120);
                        break;
                }
            }
        },
        draw(state, now) {
            const dt = lastNow === undefined ? 0 : Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
            lastNow = now;
            updateParticles(pool, dt);
            ambient += dt * AMBIENT_PER_SECOND * motion;
            while (ambient >= 1) {
                ambient -= 1;
                mote++;
                emit(pool, { x: (mote * 173) % state.arena.width, y: (mote * 97) % state.arena.height }, FENCE_COLOR, 1, 8);
            }
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.fillStyle = SPACE_COLOR;
            c.fillRect(0, 0, view.pixelWidth, view.pixelHeight);
            c.setTransform(...arenaTransform(view));
            background(c, state.arena, now, motion);
            c.strokeStyle = FENCE_COLOR;
            c.lineWidth = 3;
            c.strokeRect(0, 0, state.arena.width, state.arena.height);
            drawFood(c, state.food, sprite, now, FOOD_GLOW_RADIUS);
            for (const snake of state.opponents)
                drawSnake(c, snake, now, false);
            drawSnake(c, state.player, now, isProtected(state));
            lastPlayerHead = state.player.points[0];
            c.save();
            c.globalCompositeOperation = 'lighter';
            for (const p of pool.particles)
                if (p.life > 0) {
                    c.globalAlpha = p.life / PARTICLE_LIFE;
                    c.fillStyle = p.color;
                    c.beginPath();
                    c.arc(p.x, p.y, 2, 0, Math.PI * 2);
                    c.fill();
                }
            c.restore();
        }, liveParticles: () => liveCount(pool),
    };
};
