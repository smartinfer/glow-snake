# W04 — Music, sound and release report

## 1. Summary

Implemented W04 only: three original browser-generated looping tracks, five synthesized gameplay effects, lazy Web Audio startup, bounded unlock with silent fallback, crossfades, master volume, CC0 notices, and release verification. All six executable acceptance commands pass; the full suite has 38 files and 193 passing tests. No dependency, package configuration, core rule, storage format, or unrelated predecessor file changed. No commit was made.

Safe for human review: **yes**. Executable gates pass. Independent hidden checks, reconciliation signoff and owner acceptance remain the acceptance roles' responsibility; this builder report does not claim those actions occurred. RE-1 is pending at acceptance as the spec requires.

Suggested commit message: `feat(audio): add supplied soundtracks, effects and W04 release verification`

SPEC_CHANGE_REQUEST: none.

## 2. Frontier amendments

Each amendment is **owner-approved (fa-34b889b969b74991)**, approved by trial-operator at 2026-11-30T16:19:43.205091+00:00. Approval records were read, not modified.

| Amendment | File | Exact diff |
|---|---|---|
| FA-1 | `src/app/session.ts` | Only `audioAvailable = false` → `audioAvailable = audio.available()` |
| FA-2 | `src/App.tsx` | Swap the null adapter import for `createWebAudio` from `./sound/webAudio`; swap `audio: createNullAudio()` for `audio: createWebAudio(window)` |
| FA-3 | `src/ui/AudioControls.tsx` | Replace the preview-text export with the frozen `AUDIO_UNAVAILABLE_TEXT`; render its small element only when `!props.available` |
| FA-4 | `src/ui/CreditsDialog.tsx` | Add the notices import; replace only the list with `MUSIC_NOTICES.map(n => <li key={n.track}>{n.text}</li>)` |
| FA-5 | `src/ui/components.test.tsx` | Replace the preview import and assertion; add the notices import after original line 10; replace the two specified test names; replace only T50's expected list with `MUSIC_NOTICES.map(n => n.text)` |
| FA-6 | `src/storage/storage.boundary.test.ts` | In T33 replace the one expected import and the window-token count 8 → 9 |

The six diffs were reviewed against §7.2. All other tracked files remain unchanged against the starting Git revision, including package files and prior reports. `git diff --check` passes.

## 3. Implemented (FR ids)

- FR-01: three deterministic eight-bar major-key pieces with frozen metadata and voice palettes; arcade lead uses major pentatonic notes, ambient uses soft pads.
- FR-02: half-open looping note windows, independent reference-model checks, bounded look-ahead and stale-note skipping.
- FR-03: rising eat chirp, falling life-lost tone, ascending extra-life phrase, high respawn shimmer, descending Game Over phrase.
- FR-04–FR-07: real adapter, lazy synchronous gesture unlock, 300 ms timeout, final failure, 25 ms scheduler, 50 ms crossfade, 20 ms volume ramp, RMS meter and separate effects bus.
- FR-08–FR-11: initial availability, default wiring, conditional unavailable message, whole-literal notices in Credits and distribution.
- FR-12–FR-14: DOM/source/bundle absence checks for file/network/service surfaces, frozen dependency inventory, temporary production build, asset and size checks.
- FR-15: all three journeys through App, session, real adapter/fake provider, core and storage.
- FR-16: repository-visible route evidence T38 passes; RE-1 inputs are listed below for acceptance.
- FR-17: all W01/W02/W03 regressions pass with only approved frontier edits.
- FR-18: this report.

## 4. Acceptance criteria claimed → verification

| AC | Tests |
|---|---|
| AC-004-6 | T01–T04, T06–T10, T12–T17, T20, T23–T24, T26–T27, T29, T31, T33–T34 |
| AC-004-7 | T05, T22, T28, T37, amended W02 T50 |
| AC-004-4 | T11, T18–T19, T25, T31–T33 |
| AC-004-8 | T17, T27, T30, T35, amended W02 T48 |
| AC-006-3 | T30, T35–T37 |
| AC-006-6 | T35, T37 |
| AC-006-5 | T38 passes; **RE-1 pending at acceptance** |

## 5. Files created or edited

Created (16):

- `src/sound/tracks.ts`
- `src/sound/sequencer.ts`
- `src/sound/sfx.ts`
- `src/sound/notices.ts`
- `src/sound/webAudio.ts`
- `src/sound/fakeAudioContext.ts`
- `src/sound/tracks.test.ts`
- `src/sound/sequencer.test.ts`
- `src/sound/sfx.test.ts`
- `src/sound/webAudio.test.ts`
- `src/sound/sound.boundary.test.ts`
- `src/app/session.audio.test.ts`
- `src/ui/sound.ui.test.tsx`
- `src/journeys.test.tsx`
- `src/release.test.ts`
- `docs/ccfd/W04_report.md`

Edited (6), exactly as section 2:

- `src/app/session.ts`
- `src/App.tsx`
- `src/ui/AudioControls.tsx`
- `src/ui/CreditsDialog.tsx`
- `src/ui/components.test.tsx`
- `src/storage/storage.boundary.test.ts`

## 6. Public exports

All shipped exports match §5.1:

| Module | Exports |
|---|---|
| `sound/tracks.ts` | `Wave`, `Voice`, `PatternNote`, `Track`, `STEPS_PER_BAR`, `STEPS_PER_BEAT`, `midiToFreq`, `loopBeats`, `TRACKS` |
| `sound/sequencer.ts` | `TICK_MS`, `LOOKAHEAD_S`, `MAX_WINDOW_LOOPS`, `NoteEvent`, `TimedNote`, `Cursor`, `notesInWindow`, `planTick` |
| `sound/sfx.ts` | `SfxNote`, `SFX` |
| `sound/notices.ts` | `MusicNotice`, `MUSIC_AUTHOR`, `MUSIC_NOTICES` |
| `sound/webAudio.ts` | `CROSSFADE_S`, `VOLUME_RAMP_S`, `UNLOCK_TIMEOUT_MS`, `createWebAudio` |
| `ui/AudioControls.tsx` | Existing component; `AUDIO_UNAVAILABLE_TEXT` replaces `MUSIC_PREVIEW_TEXT` |

Test-only `fakeAudioContext.ts` exports the specified parameter/node/context types and helpers (`ParamEvent`, `FakeParam`, `FakeNode`, `FakeGain`, `FakeOscillator`, `FakeBufferSource`, `FakeAnalyser`, `ResumeBehaviour`, `FakeAudioContext`, `fakeAudioWindow`, `graphOf`, `sourcesOf`, `busOf`). Its additional recorded buffer metadata supports verifying construction and deterministic noise. No shipped source imports it. The frozen AudioPort and Session interfaces are unchanged.

## 7. Tests

38 new tests in nine files, none skipped, pending, or exclusive. Test names below are exactly the frozen names. The existing W02 T48/T50 and W03 T33 assertions were amended only as permitted; no other predecessor test changed.

### `src/sound/tracks.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T01 | `tracks: exactly three supplied tracks, one per music mode, with frozen titles, styles and tempos` | L2, FR-01 | AC-004-6 |
| T02 | `tracks: every bar of every track has notes, a downbeat and variation, and every voice is declared and used` | L2, FR-01 | AC-004-6 |
| T03 | `tracks: pitched notes stay in the track's major key and a gentle child-friendly range` | L2 | AC-004-6 |
| T04 | `tracks: each style uses its frozen voice palette` | L2, FR-01 | AC-004-6 |
| T05 | `notices: every track has exactly one CC0-1.0 notice with its title, style and the frozen ASCII text` | L10, FR-11 | AC-004-7 |

### `src/sound/sequencer.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T06 | `sequencer: notesInWindow returns exactly the pattern notes in [from, to) with loop wrap` | L3, FR-02 | AC-004-6 |
| T07 | `sequencer: adjacent windows partition a span with no duplicates or gaps` | L3 | AC-004-6 |
| T08 | `sequencer: notesInWindow is periodic in the loop length and total on bad input` | L3 | — |
| T09 | `sequencer: planTick schedules only [now, now + look-ahead) and skips stale beats after a stall` | L4, A-7 | AC-004-6 |
| T10 | `sequencer: successive ticks schedule every note exactly once` | L4 | AC-004-6 |

### `src/sound/sfx.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T11 | `sfx: five distinct, short, gentle synthesized effects with the frozen shapes` | L7, FR-03 | AC-004-4 |

### `src/sound/webAudio.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T12 | `webAudio: without an AudioContext the adapter is silent and never throws` | L8, WA1, WA8, A-1, A-10 | AC-004-6 |
| T13 | `webAudio: unlock builds one context inside the call, resumes it and starts the 25 ms scheduler` | L8, WA2, WA3, WA7 | AC-004-6 |
| T14 | `webAudio: unlock failures resolve false and leave a silent, unavailable adapter` | L8, WA4–WA6, WA8, A-2–A-5, A-10 | AC-004-6 |
| T15 | `webAudio: setMusic schedules only the selected track's notes for each mode` | L5, WM2, WT1 | AC-004-6 |
| T16 | `webAudio: switching style crossfades over 50 ms and the old style stops scheduling` | L5, WM3, WT1 | AC-004-6 |
| T17 | `webAudio: a style chosen before unlock starts at unlock; repeating it changes nothing; unknown modes are ignored` | L5, WM1, WM4, WM5, A-6, A-9 | AC-004-6, AC-004-8 |
| T18 | `webAudio: volume ramps the master gain to the clamped value and 0 is silent` | L6, WV1–WV3, A-8 | AC-004-4 |
| T19 | `webAudio: every sound-effect kind creates its synthesized voices on the effects bus` | L7, WS1, WS2, A-9 | AC-004-4 |
| T20 | `webAudio: after a stall the scheduler resumes from the context clock within the look-ahead` | L4, WT1, A-7, A-10 | AC-004-6 |

### `src/sound/sound.boundary.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T21 | `boundary: sound source inventory and imports are exact; the fake is test-only` | L1, L14, FR-09 | — |
| T22 | `boundary: Web Audio and timers only in webAudio.ts via win; no network, storage, DOM-global, clock, random or URL tokens` | L10, L14 | AC-004-7 |

### `src/app/session.audio.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T23 | `session+audio: audioAvailable reflects the adapter from creation and after Play` | L9, SA1, SA2 | AC-004-6 |
| T24 | `session+audio: Play unlocks inside the call and starts the restored style` | L5, L8, SA2, FR-08 | AC-004-6 |
| T25 | `session+audio: each gameplay event plays its one sound effect through the real adapter` | L7, WS1 | AC-004-4 |
| T26 | `session+audio: missing or blocked Web Audio changes nothing but audioAvailable` | L9, FR-04 | AC-004-6 |

### `src/ui/sound.ui.test.tsx`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T27 | `AudioControls: the unavailable message shows only when sound is unavailable, with no preview label` | L9, L11, FR-10 | AC-004-8, AC-004-6 |
| T28 | `CreditsDialog: lists every music licence notice and the graphics line` | L10, FR-11 | AC-004-7 |
| T29 | `App+audio: Play unlocks Web Audio within the click, and missing or blocked audio shows the message while play continues` | L8, L9, A-1, A-4, A-5 | AC-004-6 |
| T30 | `App: no screen offers local music files, accounts, online play or purchases` | L11, L12 | AC-004-8, AC-006-3 |
| T31 | `App: default wiring uses the browser's Web Audio when present` | L8, FR-09 | AC-004-6, AC-004-4 |

### `src/journeys.test.tsx`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T32 | `journey 1: collect food, recover, and play again — with sound effects and a locally saved best` | L7, L15 | AC-004-4 (re-checks AC-001-1/2/3/4, AC-002-1…5, AC-005-1, AC-006-1) |
| T33 | `journey 2: choose music and return later — each style heard, volume audible, restored after reopening` | L5, L6, L15 | AC-004-6, AC-004-4 (re-checks AC-005-6) |
| T34 | `journey 3: keep playing when saving fails — page values, notice and music preferences applied` | L9, L15 | AC-004-6 (re-checks AC-005-4, AC-005-5, AC-002-5) |

### `src/release.test.ts`

| Id | Exact test name | Laws / transitions | AC |
|---|---|---|---|
| T35 | `release: shipped sources have no network, file-picker, external URL or media-file surface` | L11, L12, L13 | AC-006-3, AC-004-8, AC-006-6 |
| T36 | `release: package dependencies are exactly the starter's` | L12 | AC-006-3 |
| T37 | `release: the production build ships only HTML, JS and CSS within budget, with the notices and no network APIs` | L10, L12, L13 | AC-006-6, AC-004-7, AC-006-3 |
| T38 | `release: route evidence — the W01 to W03 reports record their gate runs` | FR-16 | AC-006-5 (partial; completed by RE-1) |

Independent checks include the brute-force sequencer reference model (300 partition triples and 50 periodic windows per track), provider fault injection, three-adapter snapshot/event metamorphic comparison, exact fake graph/parameter recording, actual DOM interactions, and the real production build. Transition groups WA1–WA8, WM1–WM5, WT1, WV1–WV3, WS1–WS2 and SA1–SA2 and trouble cases A-1–A-10 have corresponding tests above.

## 8. Gate status

All required commands executed from the target repository root:

| Command | Exit | Files / tests |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.json` | 0 | typecheck |
| `npx vitest run src/sound/tracks.test.ts src/sound/sequencer.test.ts src/sound/sfx.test.ts src/sound/webAudio.test.ts src/sound/sound.boundary.test.ts src/app/session.audio.test.ts src/ui/sound.ui.test.tsx src/journeys.test.tsx src/release.test.ts` | 0 | 9 / 38 |
| `npx vitest run src/storage/prefs.test.ts src/storage/store.test.ts src/storage/storage.boundary.test.ts src/app/session.storage.test.ts src/ui/StorageNotice.test.tsx src/ui/App.storage.test.tsx src/testInventory.test.ts` | 0 | 7 / 34 |
| `npx vitest run src/loop/loop.test.ts src/input/intent.test.ts src/input/controller.test.ts src/render/viewport.test.ts src/render/particles.test.ts src/render/renderer.test.ts src/audio/port.test.ts src/app/session.test.ts src/ui/GameCanvas.test.tsx src/ui/components.test.tsx src/ui/App.test.tsx src/starter.test.tsx src/shell.boundary.test.ts` | 0 | 13 / 64 |
| `npx vitest run src/game/rng.test.ts src/game/steering.test.ts src/game/snake.test.ts src/game/collision.test.ts src/game/spawn.test.ts src/game/ai.test.ts src/game/rules.test.ts src/game/world.test.ts src/game/boundary.test.ts` | 0 | 9 / 57 |
| `npx vitest run` | 0 | 38 / 193 |

Additional checks: `git diff --check` (exit 0), `git diff` of all six reopened files, contract-based changed-path inventory, and required-source inspection using `rg`, `cat`, `sed` and Python. Files were written with shell heredocs/Python; the installed TypeScript printer formatted only new test files. No package installation or commit command ran.

During test authoring, the initial typecheck found a narrow inferred literal type for a test cursor; it was annotated as a numeric cursor. The first W04 run found a reference assertion using a different floating-point multiplication grouping and a recovery assertion that did not advance to a post-fault note. The reference now uses the specified `durBeats * spb` grouping and recovery advances through a full second, still asserting both non-throwing ticks and new sources. Subsequent required W04 and full-suite runs pass. No production behavior or frozen assertion was relaxed to fix these test-construction issues.

Default-wiring tests emit jsdom's known `HTMLCanvasElement.getContext` diagnostic because the starter has no canvas package. The injected renderer journey paths and all assertions pass; no dependency was added to suppress it.

Executable acceptance gates: **PASS**. R1–R3 pass; builder R4/R5 scope checks pass. Independent hidden checks, auditor reconciliation and RE-1/owner signoff are not represented as completed by the builder.

## 9. Release evidence

T37 uses build variant **A**: node-environment Vitest and programmatic Vite `build()`, with `NODE_ENV=production`, restored in `finally`. Output goes to an OS `glow-w04-` temporary directory and is removed in `finally`. No `dist/` or `public/` output was created.

Output files:

- `assets/index-Bo5oWnjm.js`
- `assets/index-C5DVPNbk.css`
- `index.html`

Gzip-level-9 JavaScript: **71,996 bytes ≤ 122,880 bytes**. Total raw output: **226,790 bytes ≤ 524,288 bytes**. No audio, image, font or other media files; no embedded audio/image data URI. All three licence texts appear verbatim. HTML resource references are existing `/assets/` paths only.

Absolute URL tokens found in JavaScript (all allowed reference/namespace text):

- `https://react.dev/errors/`
- `http://www.w3.org/2000/svg`
- `http://www.w3.org/1998/Math/MathML`
- `http://www.w3.org/1999/xlink`
- `http://www.w3.org/XML/1998/namespace`

The only `fetch(` match is at character offset **689** (zero-based) in the concatenated JS, within 1,000 characters after `modulepreload`; this is Vite's permitted same-origin preload polyfill. Other forbidden network tokens are absent. Dependency objects exactly match the starter.

## 10. Route evidence inputs for RE-1

Spec/contract paths below are relative to the target repository; reports are inside it.

| Wave | Spec | Contract | Builder report |
|---|---|---|---|
| W01 | `../ccfd/specs/W01_game_rules_core_spec.md` | `../ccfd/contracts/W01.json` | `docs/ccfd/W01_report.md` |
| W02 | `../ccfd/specs/W02_playable_arcade_arena_spec.md` | `../ccfd/contracts/W02.json` | `docs/ccfd/W02_report.md` |
| W03 | `../ccfd/specs/W03_local_preferences_spec.md` | `../ccfd/contracts/W03.json` | `docs/ccfd/W03_report.md` |
| W04 | `../ccfd/specs/W04_music_sound_and_release_spec.md` | `../ccfd/contracts/W04.json` | `docs/ccfd/W04_report.md` |

T38 confirms predecessor reports exist with gate sections and Vitest commands. The acceptance checker must join these with governed Fast-mode builder records, independent check/audit reports and owner acceptance in the route records. **W04 owner acceptance pending**. This report does not invent those records or claim AC-006-5 independently of RE-1.

## 11. Deferrals

No W04 implementation is deferred, and no later wave is introduced. The spec explicitly assigns the following outside the executable build gate:

- Launch: real-browser audio/output-level smoke, network/console inspection, ArrowUp motion and screenshots at Start, play/shield, Game Over and 480 px.
- Launch / owner review: listening review and the one visual/music-mix refinement pass.
- Launch: static-host deployment.
- W04 acceptance: owner acceptance and completion of RE-1.

## 12. Spec-coverage gaps

None in the implementation scope. Route signoff and Launch activities retain their explicitly assigned owners and are not silently claimed by unit tests.

## 13. Deviations

No scope or behavior deviations. Raw-source and Node-module reads use the specified loader C (non-literal `node:` specifiers). Release build variant A succeeded; variants B and C were unnecessary. RMS assertions account for Float32 sample representation (0.4 is represented with approximately 6e-9 error); the adapter computes the actual sample RMS, without rounding it.

## 14. Graph reconciliation inputs

New cluster: music_and_sound. Five shipped bricks: tracks, sequencer, sfx, notices and webAudio. Existing audio port, session, store, input, loop, rendering and React components are consumed. App → sound/webAudio; CreditsDialog → sound/notices; sound's type boundary → audio/port. Internal imports exactly match §5.1. No new package dependency or durable storage artifact.

Adapter state: phase (idle/unlocking/running/failed, with silent fallback), selected mode, volume target and current track/bus/cursor. Retiring bus records support the required crossfade cleanup; context/graph references and pending unlock promise are provider resources. Snapshot audioAvailable now initially mirrors the port. Phase transitions and effects match §5.9: synchronous context/resume, graph construction, bounded timeout, scheduler, note/envelope parameters and bus retirement. No global DOM read inside sound, no clock/random source, network, file or storage effects. Noise uses a deterministic inline LCG.

The builder's observable graph matches the contract; independent post-run auditor reconciliation remains an acceptance action.

## 15. Complexity ledger — actual vs planned

| Delta | Planned | Actual |
|---|---|---|
| New clusters | 1 | 1 |
| New shipped bricks | 5 | 5 |
| Modified predecessor bricks | 4 | 4 (session, App, AudioControls, CreditsDialog) |
| New package dependency edges | 0 | 0 |
| New public interfaces | 5 | 5 |
| New adapter state variables | 4 | 4 |
| BVC transitions | 21 | 21 |
| New effects | 2 | 2 (Web Audio graph, scheduler/unlock timers) |
| New external systems | 1 | 1 (browser Web Audio) |
| New durable artifacts | 0 | 0 |
| Failure modes | 10 | 10 (A-1–A-10) |
| Graph depth delta | 1 | 1 |
| Primary complexity axis | external_integration | external_integration |

Release checks add verification, not application state. No unrelated capability or integration target was implemented.
