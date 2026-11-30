import type { SnakeId } from '../game';
export const SNAKE_COLORS: Readonly<Record<SnakeId, string>> = { player: '#3df5ff', 'opp-1': '#ff4fd8', 'opp-2': '#a6ff3d', 'opp-3': '#ffb23d' };
export const EYE_WHITE = '#ffffff', PUPIL = '#10131f', FOOD_COLOR = '#fff27a', SHIELD_COLOR = '#e6fffb', FENCE_COLOR = '#46c8ff', SPACE_COLOR = '#070b1a';
export const BLINK_PERIOD_MS = 4000, BLINK_MS = 120;
export const BLINK_OFFSET_MS: Readonly<Record<SnakeId, number>> = { player: 0, 'opp-1': 1000, 'opp-2': 2000, 'opp-3': 3000 };
