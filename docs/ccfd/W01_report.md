# W01 — Deterministic game rules core

## 1. Summary

Implemented W01 only: the pure, seeded TypeScript rules engine and its frozen public frontier. All three acceptance commands passed. All 57 required executable tests pass; the full suite passes 58 tests including the unchanged starter harness. No W01 work is deferred, no spec change is requested, and no commit was made.

Safe for human review: **yes**. Independent hidden-test execution and checker/auditor signoff remain external acceptance responsibilities; this report does not claim them. No user-visible acceptance criteria are claimed by W01.

Suggested commit message: `feat(game): implement deterministic W01 snake rules core`

## 2. Implemented (FR ids)

- FR-01–FR-04: seeded initial world, lifecycle identity guards, screen-relative turn-limited steering, continuous motion and constrained bodies.
- FR-05–FR-06: food replacement, score, growth and one-time milestone lives.
- FR-07–FR-10: strict overlap collisions, harmless self-crossing, short clear respawn, two seconds of protection, clamp-before-body motion and exact countdown expiry.
- FR-11–FR-14: three computer snakes, feeler steering, capped growth, replacement, last-life game over and restart carrying the RNG forward.
- FR-15–FR-17: pure deterministic state transitions, ordered events, mechanically enforced source boundary and all seven Trouble outcomes.
- FR-18: this report.

## 3. Files created

All 22 allowed paths were created; no existing tracked file was modified.

- `src/game/types.ts`
- `src/game/config.ts`
- `src/game/vec.ts`
- `src/game/rng.ts`
- `src/game/steering.ts`
- `src/game/snake.ts`
- `src/game/collision.ts`
- `src/game/spawn.ts`
- `src/game/ai.ts`
- `src/game/rules.ts`
- `src/game/world.ts`
- `src/game/index.ts`
- `src/game/rng.test.ts`
- `src/game/steering.test.ts`
- `src/game/snake.test.ts`
- `src/game/collision.test.ts`
- `src/game/spawn.test.ts`
- `src/game/ai.test.ts`
- `src/game/rules.test.ts`
- `src/game/world.test.ts`
- `src/game/boundary.test.ts`
- `docs/ccfd/W01_report.md`

## 4. Public exports (`src/game/index.ts` list)

Types: `Vec`, `Arena`, `Phase`, `RngState`, `SnakeId`, `Snake`, `PlayerIntent`, `GameState`, `GameEvent`, `StepResult`, `Direction`.

Functions: `createGame`, `start`, `step`, `restart`, `normalizeAngle`, `turnToward`, `directionAngle`, `intentHeading`, `awardMilestones`, `isProtected`, `headHitsSnake`, `hitsBoundary`, `findClearSpot`, `opponentHeading`, `seedRng`, `nextFloat`, `layoutSnake`, `advanceSnake`, `growSnake`.

Constants: 
`DEFAULT_ARENA`, `STEP_DT`, `MAX_STEP_DT`, `PLAYER_SPEED`, `OPPONENT_SPEED`, `TURN_RATE`, `SEGMENT_SPACING`, `SNAKE_RADIUS`, `FOOD_RADIUS`, `START_LENGTH`, `GROWTH_PER_PELLET`, `OPPONENT_MAX_LENGTH`, `OPPONENT_COUNT`, `FOOD_COUNT`, `POINTS_PER_PELLET`, `MILESTONE_POINTS`, `START_LIVES`, `PROTECTION_SECONDS`, `PROTECTION_EPSILON`, `POINTER_DEADZONE`, `SPAWN_CANDIDATES`, `SPAWN_MARGIN`, `RESPAWN_CLEARANCE`, `FEELER_ANGLE`, `FEELER_LENGTH`.

The six vector helpers remain module-local exports from `vec.ts`, not public barrel exports. No additional core exports were introduced.

## 5. Tests (file → test names → Laws)

57 executable tests: T01–T55, T57 and T58. Exact required names were mechanically compared to §12: no missing or extra names. No skipped, focused or todo tests. T56 is the unchanged-tracked-files check.


### `src/game/rng.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T01 | `rng: same seed yields the same sequence` | L1, REQ-001 |
| T02 | `rng: values are in [0,1) and the input state is not mutated` | L2 |
| T03 | `rng: non-finite seed is coerced deterministically` | T-6, L15 |

### `src/game/steering.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T04 | `steering: directionAngle maps screen directions with Up = top` | L5, FR-03 |
| T05 | `steering: turnToward clamps to maxTurn along the shortest arc` | L3, FR-03 |
| T06 | `steering: normalizeAngle maps into (−π, π]` | FR-03 |
| T07 | `steering: opposite target turns positive; non-finite inputs keep heading` | T-7, L15 |
| T08 | `steering: a 90° keyboard request is never instant` | L3 |
| T09 | `steering: holding Up moves the head toward the top every step` | L5 |
| T10 | `steering: pointer target pulls the heading toward it` | L6, FR-03 |
| T11 | `steering: pointer within the 12-unit deadzone holds the heading` | L6 |
| T12 | `steering: non-finite intents behave exactly like none` | T-4, L15 |

### `src/game/snake.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T13 | `snake: layout puts 12 points behind the head at 10-unit spacing` | FR-01, FR-09 |
| T14 | `snake: the head advances exactly speed·dt, not on a grid` | L4, FR-04 |
| T15 | `snake: body spacing and turn limit hold over a curving run` | L3, L4 |
| T16 | `snake: opponents advance exactly 170·dt` | L4 |
| T17 | `snake: growSnake appends the tail point and respects the cap` | L7, L13 |
| T18 | `snake: an opponent never exceeds 40 points` | L13, L7 |

### `src/game/collision.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T19 | `collision: head-vs-segment uses the strict radius sum` | L9, FR-07 |
| T20 | `collision: the other snake's head counts as a segment` | FR-07, FR-11 |
| T21 | `collision: boundary is strict on all four walls` | L9, FR-07 |
| T22 | `collision: crossing your own body costs nothing` | L10, FR-08 |

### `src/game/spawn.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T23 | `spawn: findClearSpot is deterministic and consumes exactly 64 draws` | L1, FR-09 |
| T24 | `spawn: spots lie inside the 120-unit margin and face the centre` | FR-09 |
| T25 | `spawn: picks the farthest candidate and honours excludeId` | FR-09 |
| T26 | `spawn: respawned player body is clear of every opponent (200 seeds)` | L11 |
| T27 | `spawn: a crowded arena still returns a deterministic in-margin spot` | T-3, L15 |

### `src/game/ai.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T28 | `ai: a clear opponent heads for the nearest food` | FR-12 |
| T29 | `ai: an opponent turns away from a wall ahead` | FR-12 |
| T30 | `ai: an opponent turns away from another body ahead and ignores a shielded player` | FR-12, L12 |

### `src/game/rules.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T31 | `rules: awardMilestones table` | L8, FR-06 |
| T32 | `rules: milestones are not re-awarded after a respawn` | L8, BT6 |
| T33 | `rules: phase table and no-op identities` | L14, FR-02, T-1 |
| T34 | `rules: restart resets the game and carries the rng forward` | L14, BT11, FR-14 |
| T35 | `rules: protection counts down to exactly 0 after 240 steps` | L12, BT9 |

### `src/game/world.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T36 | `world: createGame builds the documented initial state` | FR-01, T-5 |
| T37 | `world: eating a pellet adds 10 points, 3 points of length, and keeps 20 pellets` | L7, FR-05 |
| T38 | `world: the third pellet awards an extra life` | L8, FR-06 |
| T39 | `world: hitting an opponent costs exactly one life and keeps the score` | L9, FR-07, BT6 |
| T40 | `world: hitting the boundary costs exactly one life and keeps the score` | L9, FR-07 |
| T41 | `world: respawn is short, protected, clear and keeps the score` | L11, FR-09 |
| T42 | `world: a collision 1.99 s after respawn is ignored; at 2.01 s it costs a life` | L12, BT7, FR-10 |
| T43 | `world: a shielded player is no hazard, is not hurt, and stays inside the fence` | L12, FR-10 |
| T44 | `world: a crashed opponent is replaced in the same step` | L13, FR-11 |
| T45 | `world: three opponents exist after every step of long runs` | L13 |
| T46 | `world: the last life ends the game once and freezes it` | L14, BT8, FR-13 |
| T47 | `world: events are ordered by resolution phase` | L16, L7, L8, L9, L11, FR-15 |
| T48 | `world: identical seeds and inputs give identical runs` | L1, FR-15 |
| T49 | `world: step never mutates its input` | L2, FR-15 |
| T50 | `world: invalid dt is a no-op` | T-2, L15 |
| T51 | `world: lives always equal 3 + milestones − lives lost` | L8 |
| T52 | `world: journey-1 rule path (sequence + smoke)` | L7, L8, L9, L11, L12, L14; BT1, BT5–BT9, BT11 |
| T57 | `world: smoke — 10,000 steps of hostile input never throw and keep invariants` | L15, L7, L13 |
| T58 | `world: a milestone earned in the same step saves a last-life collision` | L14, L8, L9, BT6, BT8, FR-13 |

### `src/game/boundary.test.ts`

| ID | Test name | Contract mapping |
|---|---|---|
| T53 | `boundary: source inventory is exact and imports are local` | L2, FR-16 |
| T54 | `boundary: no forbidden globals in core sources` | L2, FR-16 |
| T55 | `boundary: a full run calls no clock or random source` | L2 |

Coverage: L1–L16, BT1–BT13, and T-1–T-7 have their specified tests. The 200-seed spawn availability/body-clearance checks pass without seed skips. Long runs cover 20 × 3,000 opponent-count steps, 10 × 5,000 life-accounting steps with injected food/collisions, two matching 2,400-step runs, and 10,000 hostile-input steps. The sequence test exercises food → milestone → collision → protection expiry → game over → restart.

T53/T54 use source loader A; exact inventory and non-vacuity assertions passed. T55 observed zero calls to ambient randomness or clocks. The unchanged starter is covered by the full-suite gate and the zero tracked-file diff (T56).

## 6. Gate status

| Required command | Exit | Result |
|---|---:|---|
| `npx tsc --noEmit -p tsconfig.json` | 0 | PASS, no diagnostics; run twice, both passed |
| `npx vitest run src/game/rng.test.ts src/game/steering.test.ts src/game/snake.test.ts src/game/collision.test.ts src/game/spawn.test.ts src/game/ai.test.ts src/game/rules.test.ts src/game/world.test.ts src/game/boundary.test.ts` | 0 | PASS, 9 files / 57 tests |
| `npx vitest run` | 0 | PASS, 10 files / 58 tests |

Actual targeted-suite summary:

```text
Test Files  9 passed (9)
     Tests  57 passed (57)
  Duration  10.35s
```

Actual full-suite summary:

```text
Test Files  10 passed (10)
     Tests  58 passed (58)
  Duration  10.11s
```

Additional read-only checks: required test-name comparison found 57/57 exact names; allowed-path comparison passed; `git diff HEAD --` returned zero bytes; no skipped/focused/todo tests were found. Package configuration, lockfile, starter metadata and starter source files are unchanged. No build output was generated. Hidden tests were neither read nor authored; independent signoff is not asserted.

## 7. Deferrals (§15, by wave id)

No implementation or test requirement within W01 is deferred. The following are the spec's existing later-wave ownership boundaries:

- **W02:** user-visible delivery and AC-001/AC-002 claims; keyboard/pointer mapping, fixed-step loop, viewport, session controller, page best score, announcements, event forwarding, renderer/palette, shield/particles/interpolation, HUD/screens and responsive layout (AC-003 and AC-006-1).
- **W03:** persisted best score/preferences and storage failure notice (AC-005); automated-test inventory claim (AC-006-2).
- **W04:** sound/music (AC-004), static no-network/no-file-API release checks (AC-006-3), asset budget (AC-006-6), route evidence (AC-006-5).
- **Launch:** real-browser ArrowUp canvas check and screenshots.

## 8. Spec-coverage gaps

None. No SPEC_CHANGE_REQUEST.

## 9. Deviations

None. Primary source loader A type-checks and transforms successfully. No dependency or configuration changes were necessary. Initial world construction uses the explicitly permitted partial opponent list; each placement considers only snakes already placed.

## 10. Graph reconciliation inputs

- Added cluster: `game_rules_core`; bricks: steering, snake, collision, spawn, AI, rules, world; support modules: types, config, vec, RNG, index.
- Public frontier: exactly the §5.1 barrel exports and §5.2 constants listed above.
- New BVC state variables: phase, lives, score, milestonesAwarded, protectedFor, rng.
- Transitions: BT1–BT13, including collision guards evaluated after same-step milestone awards.
- Effects: none. Events are returned values, with no logging or other effect sink.
- Imports: local `./` siblings only in all non-test core sources; mechanically checked. No existing application module imports the core yet.
- Dependency changes: none. External systems and durable artifacts: none.
- Failure modes: T-1–T-7, handled by identity no-ops, deterministic fallbacks or numeric sanitization as specified.

## 11. Complexity ledger, actual vs planned

| Dimension | Planned delta | Actual delta |
|---|---:|---:|
| Clusters | 1 | 1 |
| Bricks | 7 | 7 |
| Modified bricks | 0 | 0 |
| Package dependency edges | 0 | 0 |
| Public interfaces | 1 | 1 |
| BVC state variables | 6 | 6 |
| BVC transitions | 13 | 13 |
| Effects | 0 | 0 |
| External systems | 0 | 0 |
| Durable artifacts | 0 | 0 |
| Failure modes | 7 | 7 |
| Graph depth | +1 | +1 |

Classification remains C2/R1; primary complexity axis is `state_machine` over `typed_core`. The seven pure one-file bricks follow the planned decomposition. No undeclared public interface, external edge or effect was added.
