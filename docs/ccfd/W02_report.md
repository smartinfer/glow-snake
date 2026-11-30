# W02 — Playable arcade arena

## 1. Summary

Implemented W02 only: the playable browser shell over the unchanged W01 rules core. All four required acceptance commands pass: 64 W02 tests, 57 W01 regression tests, and 121 tests across 22 files in the full suite. No W02 implementation or testing work is deferred. No SPEC_CHANGE_REQUEST. No commit or build output was created.

Safe for human review: **yes**. Independent hidden-test execution and checker/auditor signoff remain external acceptance responsibilities; this report does not claim them.

Suggested commit message: `feat(arcade): implement W02 playable arena and complete screen inventory`

## 2. Implemented (FR ids)

- FR-01–FR-05: capped 120 Hz loop, keyboard/pointer arbitration, inverse coordinate mapping, responsive viewport and canvas lifecycle.
- FR-06–FR-13: session delegates rules to W01, stable HUD snapshots, page best, ordered silent sound calls, announcements, scoring/growth, milestone lives, shield countdown, Game Over/Restart, opponent replacement and harmless self-crossing.
- FR-14–FR-18: distinct neon snakes with tapered bodies and blinking eyes, additive food glow, animated star/nebula/hex background, fence, shield, bounded event/ambient particles and float-precision rendering.
- FR-19–FR-22: all screens, frozen design tokens and text, responsive controls, focus trapping/return, Credits pause, live region, page-only notice and null audio controls.
- FR-23–FR-25: exact source inventory, import/effect boundaries, typed browser fallbacks, required tests and this report.

## 3. Acceptance criteria claimed → tests that verify them

| Criterion | Tests |
|---|---|
| AC-001-1 | T07, T09, T11, T27, T32, T53 |
| AC-001-2 | T06, T10–T13, T43, T53, T55 |
| AC-001-3 | T33, T54 |
| AC-001-4 | T21, T39, T56 |
| AC-001-5 | T38, T57 |
| AC-002-1 | T30, T31, T34, T46, T52, T54 |
| AC-002-2 | T34, T54 |
| AC-002-3 | T34, T54 |
| AC-002-4 | T02, T05, T26, T35, T46, T54 |
| AC-002-5 | T37, T49, T54 |
| AC-003-4 | T21, T22 |
| AC-003-5 | T23, T52, T60 |
| AC-003-2 | T17–T19, T23–T25, T43, T52 |
| AC-003-3 | T01, T04, T27, T32 |
| AC-006-1 | T14–T16, T28, T41, T42, T60 |

All 15 claimed criteria have executable evidence. Browser pixel/aesthetic judgment remains the specified Launch check.

## 4. Files created or replaced

Exactly the 39 allowed paths: 24 shipped sources (including CSS), one test-support module, 13 test files, and this report. Only `src/App.tsx` and `src/starter.test.tsx` replace existing files; the other 37 paths are new.

- `src/App.tsx` — replaced
- `src/loop/loop.ts` — created
- `src/input/intent.ts` — created
- `src/input/controller.ts` — created
- `src/render/palette.ts` — created
- `src/render/viewport.ts` — created
- `src/render/sprites.ts` — created
- `src/render/background.ts` — created
- `src/render/snakes.ts` — created
- `src/render/food.ts` — created
- `src/render/particles.ts` — created
- `src/render/renderer.ts` — created
- `src/audio/port.ts` — created
- `src/app/session.ts` — created
- `src/ui/GameCanvas.tsx` — created
- `src/ui/Hud.tsx` — created
- `src/ui/StartOverlay.tsx` — created
- `src/ui/AudioControls.tsx` — created
- `src/ui/GameOverDialog.tsx` — created
- `src/ui/CreditsDialog.tsx` — created
- `src/ui/StorageNotice.tsx` — created
- `src/ui/useSession.ts` — created
- `src/ui/useDialogFocus.ts` — created
- `src/ui/styles.css` — created
- `src/testkit.ts` — created
- `src/starter.test.tsx` — replaced
- `src/loop/loop.test.ts` — created
- `src/input/intent.test.ts` — created
- `src/input/controller.test.ts` — created
- `src/render/viewport.test.ts` — created
- `src/render/particles.test.ts` — created
- `src/render/renderer.test.ts` — created
- `src/audio/port.test.ts` — created
- `src/app/session.test.ts` — created
- `src/ui/GameCanvas.test.tsx` — created
- `src/ui/components.test.tsx` — created
- `src/ui/App.test.tsx` — created
- `src/shell.boundary.test.ts` — created
- `docs/ccfd/W02_report.md` — created

## 5. Public exports (per module, vs §5.1)

The frozen public names and signatures are implemented. React component return types are inferred as React JSX elements. The four rendering helper modules have internal default exports, consumed only by the renderer; they add no public shell interface. Test-support exports are used only in tests.

| Module | Exports |
|---|---|
| `src/App.tsx` | `App` |
| `src/loop/loop.ts` | `MAX_CATCHUP_STEPS`, `STEP_EPSILON`, `FrameSource`, `planSteps`, `startLoop` |
| `src/input/intent.ts` | `keyToDirection`, `clientToArena`, `isFormControlTarget` |
| `src/input/controller.ts` | `InputController`, `createInputController` |
| `src/render/palette.ts` | `SNAKE_COLORS`, `EYE_WHITE`, `PUPIL`, `FOOD_COLOR`, `SHIELD_COLOR`, `FENCE_COLOR`, `SPACE_COLOR`, `BLINK_PERIOD_MS`, `BLINK_MS`, `BLINK_OFFSET_MS` |
| `src/render/viewport.ts` | `MAX_DPR`, `Viewport`, `fitViewport`, `arenaTransform` |
| `src/render/sprites.ts` | `internal default: glowSprite` |
| `src/render/background.ts` | `internal default: background` |
| `src/render/snakes.ts` | `internal default: drawSnake` |
| `src/render/food.ts` | `internal default: drawFood` |
| `src/render/particles.ts` | `PARTICLE_CAPACITY`, `PARTICLE_LIFE`, `Particle`, `ParticlePool`, `createParticles`, `emit`, `updateParticles`, `liveCount` |
| `src/render/renderer.ts` | `BURST`, `REDUCED_MOTION_FACTOR`, `AMBIENT_PER_SECOND`, `FOOD_GLOW_RADIUS`, `Renderer`, `RendererOptions`, `RendererFactory`, `createRenderer` |
| `src/audio/port.ts` | `MusicMode`, `MUSIC_MODES`, `SfxKind`, `AudioPort`, `AudioCall`, `NullAudio`, `createNullAudio` |
| `src/app/session.ts` | `DEFAULT_MUSIC_MODE`, `DEFAULT_VOLUME`, `SessionCore`, `HudSnapshot`, `Session`, `createSession` |
| `src/ui/GameCanvas.tsx` | `ARENA_FALLBACK_TEXT`, `GameCanvas` |
| `src/ui/Hud.tsx` | `Hud` |
| `src/ui/StartOverlay.tsx` | `StartOverlay` |
| `src/ui/AudioControls.tsx` | `MUSIC_PREVIEW_TEXT`, `AudioControls` |
| `src/ui/GameOverDialog.tsx` | `GameOverDialog` |
| `src/ui/CreditsDialog.tsx` | `GRAPHICS_CREDIT_TEXT`, `CreditsDialog` |
| `src/ui/StorageNotice.tsx` | `STORAGE_NOTICE_TEXT`, `StorageNotice` |
| `src/ui/useSession.ts` | `useSession` |
| `src/ui/useDialogFocus.ts` | `useDialogFocus` |

## 6. Tests (file → test names → Laws/AC)

64 executable tests use the exact §12 names. Mechanical comparison found 64/64 names and no `.skip`, `.only` or `.todo`. The scripted fixtures transform inputs before invoking the real core; they never substitute game outcomes. Seed 2026 is used for flow fixtures (T32 also uses its required seed 1).


### `src/loop/loop.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T01 | `loop: planSteps converts elapsed time into whole fixed steps` | L2, FR-01 | AC-003-3 |
| T02 | `loop: planSteps caps catch-up at 5 steps and drops the leftover` | L2, W-3 | AC-002-4 |
| T03 | `loop: planSteps treats invalid input as no time` | L2, W-3 | — |
| T04 | `loop: startLoop runs steps then one frame per animation frame and stops cleanly` | L2, FR-01, UT7 | AC-003-3 |
| T05 | `loop: a 10-second gap advances at most 5 steps` | L2, W-3 | AC-002-4 |

### `src/input/intent.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T06 | `input: keyToDirection maps arrows and WASD in both cases` | L3, FR-02 | AC-001-2 |
| T07 | `input: clientToArena inverts the viewport transform` | L5, FR-02 | AC-001-1 |
| T08 | `input: clientToArena maps letterbox margins outside the arena` | L4, L5 | AC-001-1 |

### `src/input/controller.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T09 | `controller: pointer moves give an arena-coordinate pointer intent` | FR-02, L4 | AC-001-1 |
| T10 | `controller: Arrow and WASD give screen headings; Up is the top` | L3, L4 | AC-001-2 |
| T11 | `controller: the most recent device and most recent held key win` | L4, FR-03 | AC-001-1, AC-001-2 |
| T12 | `controller: keys on form controls never steer and keep their default` | L4, W-4 | AC-001-2 |
| T13 | `controller: releasing keys keeps the heading, blur clears held keys, dispose detaches` | L4 | AC-001-2 |

### `src/render/viewport.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T14 | `viewport: fitViewport keeps the whole arena visible at 480×800 and 1440×900` | L5, FR-04 | AC-006-1 |
| T15 | `viewport: largest uniform scale, centred, for any positive size` | L5 | AC-006-1 |
| T16 | `viewport: invalid sizes and dpr are clamped` | L5, W-8 | AC-006-1 |

### `src/render/particles.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T17 | `particles: the pool never grows beyond 256` | L7, FR-17 | AC-003-2 |
| T18 | `particles: particles move, fade and expire` | L7 | AC-003-2 |
| T19 | `particles: invalid counts and dt are ignored` | L7, W-9 | — |

### `src/render/renderer.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T20 | `renderer: returns null when the canvas has no 2D context` | L6, W-1 | — |
| T21 | `renderer: four snakes in four distinct palette colours with eyes and pupils` | L6, FR-12, FR-14 | AC-003-4, AC-001-4 |
| T22 | `renderer: every pellet gets an additive glow sprite` | L6, FR-15 | AC-003-4 |
| T23 | `renderer: background layers and energy fence are drawn every frame and drift over time` | L6, FR-16 | AC-003-5, AC-003-2 |
| T24 | `renderer: events produce particle bursts with the frozen counts; reduced motion keeps fewer but visible` | L7, FR-17 | AC-003-2 |
| T25 | `renderer: ambient particles appear without events` | L7 | AC-003-2 |
| T26 | `renderer: the protected player gets a shield ring only while protected` | L6, FR-14 | AC-002-4 |
| T27 | `renderer: positions are drawn at full precision, not snapped to a grid` | L6, FR-18 | AC-003-3, AC-001-1 |
| T28 | `renderer: resize applies the viewport transform` | L6, L10 | AC-006-1 |

### `src/audio/port.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T29 | `audio: null adapter records calls and is silent` | FR-22 | — |

### `src/app/session.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T30 | `session: a new session is ready with page defaults` | L8, FR-06 | AC-002-1 |
| T31 | `session: start unlocks audio once and starts the game` | L8, W-5, W-6, UT1, UT11 | AC-002-1 |
| T32 | `session: tick delegates to the core step and returns its events` | L1, L8 | AC-001-1, AC-003-3 |
| T33 | `session: food raises score by 10 and best follows live` | L8, FR-06, FR-08 | AC-001-3 |
| T34 | `session: milestone life, collision cost and respawn reach the snapshot` | L8, FR-09, FR-10 | AC-002-1, AC-002-2, AC-002-3 |
| T35 | `session: the shield countdown in the snapshot ends exactly at 2 s` | L8, FR-07, FR-09 | AC-002-4 |
| T36 | `session: the snapshot is stable when nothing HUD-visible changes` | L8 | — |
| T37 | `session: the last life gives gameOver, and restart keeps the page best` | L8, W-5, UT3, UT10 | AC-002-5 |
| T38 | `session: self-crossing costs no life` | L1, FR-13 | AC-001-5 |
| T39 | `session: crashed opponents are replaced and three remain` | FR-12 | AC-001-4 |
| T40 | `session: music and volume are page-live and reach the audio port` | L8, W-7 | — |

### `src/ui/GameCanvas.test.tsx`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T41 | `GameCanvas: sizes the canvas to the host and follows window resize` | L10, FR-05, W-2, UT9 | AC-006-1 |
| T42 | `GameCanvas: uses ResizeObserver when available` | L10, FR-05 | AC-006-1 |
| T43 | `GameCanvas: each frame ticks the session with the current intent, forwards events, then draws` | FR-05, L2, UT7, UT8 | AC-001-2, AC-003-2 |
| T44 | `GameCanvas: shows a text fallback when the arena cannot be drawn` | W-1, FR-05 | — |
| T45 | `GameCanvas: pauses ticks while paused, and stops loop and input on unmount` | FR-05, UT4, UT5 | — |

### `src/ui/components.test.tsx`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T46 | `Hud: shows score, lives, best and the shield only from the snapshot` | L9, FR-07 | AC-002-1, AC-002-4 |
| T47 | `StartOverlay: title, three instructions, best, audio controls, Credits and focused Play` | L9, FR-19 | — |
| T48 | `AudioControls: radios and slider reach their handlers with the preview label` | FR-22, L11 | — |
| T49 | `GameOverDialog: dialog semantics, scores, focus on Restart, focus kept inside` | L9, FR-11 | AC-002-5 |
| T50 | `CreditsDialog: graphics line, placeholder music lines, Close and Escape` | L9, FR-19 | — |
| T51 | `StorageNotice: states the page-only truth` | L9, FR-19 | — |

### `src/ui/App.test.tsx`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T52 | `App: start screen over the live arena; Play starts a game and focuses the arena` | L9, L12, UT1, UT8 | AC-002-1, AC-003-5, AC-003-2 |
| T53 | `App: mouse then keyboard steering curve the snake smoothly` | L3, L4, FR-02, FR-03 | AC-001-1, AC-001-2 |
| T54 | `App: journey 1 without persistence — food, extra life, crash, shield, Game Over, Restart` | L8, L9, L12, UT1–UT3, UT7 | AC-001-3, AC-002-1, AC-002-2, AC-002-3, AC-002-4, AC-002-5 |
| T55 | `App: key presses on the music radios and volume slider never steer` | L4, L12, UT6 | AC-001-2 |
| T56 | `App: three opponents remain after an opponent crash` | FR-12 | AC-001-4 |
| T57 | `App: crossing your own body during play costs no life` | FR-13 | AC-001-5 |
| T58 | `App: Escape returns focus to the arena; Credits opens, pauses, and closes from Start and HUD` | L12, UT4–UT6 | — |
| T59 | `App: no screen contains a file input or claims saving` | L9, L11 | — |
| T60 | `App: every screen uses the sci-fi token frame over the arena canvas` | L10, FR-19, FR-20 | AC-003-5, AC-006-1 |

### `src/starter.test.tsx`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T61 | `starter: the app renders its title heading with default wiring` | FR-19, W-1, W-10 | — |

### `src/shell.boundary.test.ts`

| ID | Test name | Maps to | AC |
|---|---|---|---|
| T62 | `boundary: W02 source inventory is exact` | L11, FR-23 | — |
| T63 | `boundary: shell imports reach the core only through its barrel; packages limited to react` | L1, L11 | — |
| T64 | `boundary: no network, storage, file, Web Audio or clock tokens in shell sources` | L11, FR-23 | — |

Coverage includes Laws L1–L12, transitions UT1–UT11, Trouble W-1–W-10 and all seven declared effects. T54 additionally verifies the new-best announcement after beating a previous nonzero best. T45 exercises StrictMode cleanup. T61 covers both ordinary default wiring and absent rAF/cancel/matchMedia APIs. T43 asserts event forwarding precedes drawing.

Plausible-mutation resistance was assessed against concrete assertions (mutants were not executed): reversed Up fails T06/T10/T53; missing control filtering or slider preventDefault fails T12/T55; retained loop backlog fails T02/T05; max viewport scale or missing offset fails T07/T14/T15; per-tick snapshots fail T36; reset best fails T37/T54; floor shield rounding fails T35; missing/duplicate snake colours or eyes fails T21; missing additive glow fails T22; static background fails T23; growing particles or zero reduced-motion emission fails T17/T24/T25; deep core imports fail T63.

## 7. Gate status

All commands ran from the target repository root using the existing toolchain.

| Required command | Exit | Final result |
|---|---:|---|
| `npx tsc --noEmit -p tsconfig.json` | 0 | PASS; strict type check, no diagnostics |
| `npx vitest run src/loop/loop.test.ts src/input/intent.test.ts src/input/controller.test.ts src/render/viewport.test.ts src/render/particles.test.ts src/render/renderer.test.ts src/audio/port.test.ts src/app/session.test.ts src/ui/GameCanvas.test.tsx src/ui/components.test.tsx src/ui/App.test.tsx src/starter.test.tsx src/shell.boundary.test.ts` | 0 | PASS; 13 files / 64 tests (2.30 s) |
| `npx vitest run src/game/rng.test.ts src/game/steering.test.ts src/game/snake.test.ts src/game/collision.test.ts src/game/spawn.test.ts src/game/ai.test.ts src/game/rules.test.ts src/game/world.test.ts src/game/boundary.test.ts` | 0 | PASS; 9 files / 57 tests (10.12 s) |
| `npx vitest run` | 0 | PASS; 22 files / 121 tests (11.42 s) |

Final targeted output:

```text
Test Files  13 passed (13)
     Tests  64 passed (64)
```

Final regression output:

```text
Test Files  9 passed (9)
     Tests  57 passed (57)
```

Final full-suite output:

```text
Test Files  22 passed (22)
     Tests  121 passed (121)
```

The default-wiring smoke test emits jsdom's expected “HTMLCanvasElement getContext not implemented” diagnostic; the renderer returns null and the fallback is asserted. No test fails or skips because of it.

During development, focused Vitest runs found two collision-fixture geometry failures, a beforeEach callback accidentally returning a spy, and empty CSS raw reads. The fixture now places an opponent head on the post-move head, the hook returns nothing, and the permitted loader fallback supplies actual source bytes. No prescribed assertions were removed or relaxed.

Additional commands/checks: `git status --short`, `git diff --stat`, `git diff --name-only`, `git ls-files --others --exclude-standard`, and `git diff HEAD -- src/game docs/ccfd/W01_report.md package.json package-lock.json tsconfig.json vite.config.ts src/main.tsx src/vitest.setup.ts`; Python compared the path allowlist and exact test names; the installed TypeScript printer formatted only allowed files and its AST enumerated exports. W01 and reserved files have zero diff. No dependency changes. No hidden files were read or authored. Hidden-test and independent audit signoff are not asserted.

## 8. Demonstration notes

The owner-run demonstration is `npm run build && npm run preview -- --port {port} --strictPort`. No build or browser action was performed during this wave.

Start → Play → mouse/keyboard steering → three pellets (30 points, 4 lives) → crash (3 lives, 30 points, short shielded snake) → shield expiry → Game Over → Restart (0 points, 3 lives, page best retained) is exercised by the tests. Credits pauses ticks while background drawing continues and returns focus to its opener. Resize follows the host using observation or the window fallback.

The UI visibly labels all specified unfinished integrations: “Music preview — soundtrack not connected yet”; the page-only saving notice; three placeholder music licence lines. Graphics are original code-drawn art. Launch owns real-browser screenshots, canvas pixels, native slider key behavior and subjective steering/art review.

## 9. Deferrals (§15, by wave id)

No W02 requirement is deferred. These are the spec's existing later-wave ownership boundaries:

- **W03:** PreferenceStore, persisted best/mode/volume, storageStatus and saving/failed notice states; automated test inventory claim AC-006-2.
- **W04:** real Web Audio/music/effects/volume, CC0 notices, unavailable-audio state and removal of preview labels; three-journey file, release source/bundle scans, asset budget and route evidence.
- **Launch:** real-browser canvas pixel and ArrowUp checks, 480/1440 screenshots and native slider ArrowRight behavior.

## 10. Spec-coverage gaps

None for W02. No SPEC_CHANGE_REQUEST. External checker/auditor and hidden-test signoff remain outside the builder's claim.

## 11. Deviations

Only the explicitly permitted source-loader fallback: loader A returned an empty string for `styles.css`; loader B was executed and failed the same non-vacuity/CSS assertions. Loader C (non-literal `node:fs` import, no Node typings) is used for T60 and T62–T64. All original assertions remain. No reserved configuration or dependency was changed. No other behavioral or scope deviation.

## 12. Graph reconciliation inputs

- One new cluster: playable_arcade_shell consuming the frozen W01 barrel. No changes to core rules or core exports.
- Public frontiers: Session/HudSnapshot, AudioPort/MusicMode, Viewport/fitViewport, Renderer/RendererFactory and App. Internal rendering helpers are not alternative ports.
- State: core-derived screen, creditsOpen, page best, bestAtGameStart, music mode, volume, announcement, loop accumulator, input arbitration and particle pool, as planned. Pending-start state, stable snapshot/listeners, frame baseline, viewport, ambient fraction and focus refs implement the specified lifecycles rather than adding transitions.
- Transitions: UT1–UT11, guarded by core phase or Credits state; no additional product state machine.
- Effects: Canvas drawing, rAF scheduling/cancellation, DOM input/focus listeners, resize observation/fallback, aria-live output, runtime title, and silent audio-port calls. Test-only filesystem reads are not shipped effects.
- Imports: React and relative shell modules; W01 reached only through its barrel. No runtime testkit imports. The renderer/sprite type-only reference is erased and creates no runtime dependency cycle.
- Dependencies added: none. External systems: browser Canvas 2D only. Durable artifacts/stores: none.
- Scope verification: 39 allowed changed paths; W01 source/tests/report byte-identical to HEAD, reserved configuration and lockfile unchanged. Source inventory, forbidden tokens and import checks pass.

## 13. Complexity ledger, actual vs planned (§5.9)

| Dimension | Planned delta | Actual delta |
|---|---:|---:|
| Clusters | 1 | 1 |
| Bricks (spec grouping) | 16 | 16 |
| Modified core bricks | 0 | 0 |
| Package dependency edges | 0 | 0 |
| Public interfaces | 5 | 5 |
| BVC state-variable groups | 10 | 10 |
| Transitions | 11 | 11 |
| Effects | 7 | 7 |
| External systems | 1 | 1 |
| Durable artifacts | 0 | 0 |
| Failure modes | 10 | 10 |
| Graph depth | +3 | +3 |

C2/R2 and the primary axis `ui` remain unchanged. The spec's justification for more than five bricks applies: this is the single complete navigable-UI wave, with storage and real audio owned by later waves. Builder reconciliation found no unexpected capability, effect, dependency or frontier amendment. Ready for independent review; owner signoff is not self-issued.
