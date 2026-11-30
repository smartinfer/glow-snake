export type Vec = { x: number; y: number }
export type Arena = { width: number; height: number }
export type Phase = 'ready' | 'playing' | 'gameOver'
export type RngState = { s: number }                       // Mulberry32 state, uint32
export type SnakeId = 'player' | 'opp-1' | 'opp-2' | 'opp-3'
export type Snake = {
  id: SnakeId
  points: Vec[]          // points[0] is the head; consecutive points ≤ SEGMENT_SPACING apart
  heading: number        // radians, normalised to (−π, π]; y-down canvas space
  targetLength: number   // number of points the body must have; points.length === targetLength after every step
}
export type PlayerIntent =
  | { kind: 'pointer'; target: Vec }   // arena coordinates
  | { kind: 'heading'; angle: number } // screen-relative radians, Up = −π/2
  | { kind: 'none' }
export type GameState = {
  phase: Phase
  arena: Arena
  rng: RngState
  score: number               // non-negative integer, multiple of 10
  lives: number               // non-negative integer
  milestonesAwarded: number   // number of 30-point milestones already converted into lives this game
  protectedFor: number        // seconds of game time of protection left, ≥ 0
  player: Snake
  opponents: [Snake, Snake, Snake]  // ids 'opp-1', 'opp-2', 'opp-3' in that order
  food: Vec[]                 // length FOOD_COUNT
}
export type GameEvent =
  | { type: 'FoodEaten'; snakeId: SnakeId; pos: Vec }
  | { type: 'ExtraLife'; lives: number }
  | { type: 'LifeLost'; pos: Vec }
  | { type: 'PlayerRespawned'; pos: Vec }
  | { type: 'GameOver'; score: number }
  | { type: 'OpponentRespawned'; id: SnakeId; from: Vec; to: Vec }
export type StepResult = { state: GameState; events: GameEvent[] }
export type Direction = 'up' | 'down' | 'left' | 'right'

