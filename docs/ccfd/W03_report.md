# W03 local_preferences — Builder report

## 1. Summary

Implemented W03 only: versioned local preferences for best score, music mode and volume, with a storage probe, total per-field parsing, permanent fallback after write failure, session restoration, and a status-driven notice. All 34 new tests and all 121 predecessor tests pass. No W03 work is deferred. No SPEC_CHANGE_REQUEST. Safe for human review; no commit made.

Suggested commit message: `feat(storage): persist arcade preferences with fail-closed fallback`

## 2. Frontier amendments

| Amendment | File | Exact diff summary | Builder signoff status |
|---|---|---|---|
| FA-1 | `src/app/session.ts` | Added storage import, optional store defaulting to memory, one load at creation, restored best/baseline/mode/volume, snapshot storageStatus, persist helper, one save before publishing each best increase and accepted music/volume change. Existing constants and all other behavior retained. | owner approval pending |
| FA-2 | `src/app/session.test.ts` | Only W02 T30's expected snapshot literal gains `storageStatus: 'unavailable'`; no other character changes. | owner approval pending |
| FA-3 | `src/ui/StorageNotice.tsx` | Added StoreStatus type import; replaced text with exact W03 wording; optional status prop renders null iff saving. | owner approval pending |
| FA-4 | `src/App.tsx` | Added store factory/accessor import, default session store wiring, and status prop on the existing notice. | owner approval pending |

The required builder status above leaves acceptance decisions to the owner. Read-only context: the supplied W03 contract already records all four as `owner_approved: true`, by `trial-operator`, change request `fa-47caa9743e1d4b80`. The builder neither changed nor re-recorded those decisions.

## 3. Implemented (FR ids)

- FR-01: total own-data-property normalization, parsing, exact serialization and defaults.
- FR-02–FR-04: probe/load, fail-closed writes and page-only memory adapter.
- FR-05–FR-07: restored session state/audio values, save-on-change and mirrored status with page-only default.
- FR-08–FR-10: exact truthful notice, uninterrupted play across storage states, browser store composition.
- FR-11–FR-13: storage/import/token boundaries, named automated-test inventory, and predecessor regressions.

## 4. Acceptance criteria claimed → tests

| Criterion | Evidence |
|---|---|
| AC-005-1 | T01, T03, T05, T06, T08, T09, T16–T18, T26, T30 |
| AC-005-6 | T03–T05, T08, T09, T16, T19, T27, T30 |
| AC-005-4 | T11, T12, T20, T23–T25, T28–T30 |
| AC-005-5 | T10–T13, T15, T20–T22, T28, T29 |
| AC-006-2 | T34 and all four executable test-suite commands |

## 5. Files created or edited

Created:

- `src/storage/prefs.ts`
- `src/storage/store.ts`
- `src/storage/fakeStorage.ts`
- `src/storage/prefs.test.ts`
- `src/storage/store.test.ts`
- `src/storage/storage.boundary.test.ts`
- `src/app/session.storage.test.ts`
- `src/ui/StorageNotice.test.tsx`
- `src/ui/App.storage.test.tsx`
- `src/testInventory.test.ts`
- `docs/ccfd/W03_report.md`

Edited (only reopened paths):

- `src/app/session.ts`
- `src/app/session.test.ts`
- `src/ui/StorageNotice.tsx`
- `src/App.tsx`

## 6. Public exports (versus §5.1)

- `storage/prefs.ts`: `PREFS_KEY`, `Prefs`, `DEFAULT_PREFS`, `normalizePrefs`, `parsePrefs`, `serializePrefs`; exactly §5.1.
- `storage/store.ts`: `PROBE_KEY`, `PROBE_VALUE`, `StoreStatus`, `PreferenceStore`, `createPreferenceStore`, `createMemoryStore`, `getBrowserStorage`; exactly §5.1.
- `storage/fakeStorage.ts` (test-only): `StorageCall`, `FakeStorage`, `fakeStorage`, `throwingStorage`, `failAfterWrites`; exactly §12.
- `app/session.ts`: existing exports retained; optional store dependency and `HudSnapshot.storageStatus` added. `Session` methods unchanged.
- `ui/StorageNotice.tsx`: same two exports; exact new constant and optional status prop.
- `App.tsx`: same `App` export and public props.

## 7. Tests (file → name → Laws/AC)

All tests use the exact spec names and Tnn comments; none is skipped, exclusive or todo. The following mappings are from the frozen spec. Additional assertions within these tests cover inherited/accessor properties, throwing and revoked proxies, probe read failure, corrupt initial data, load-copy isolation and non-finite volume rejection.

| File | Test | Laws / contract mapping | AC |
|---|---|---|---|
| `src/storage/prefs.test.ts` | T01: prefs: parsePrefs returns defaults for null, empty and non-JSON input | L2, FR-01, S-7 | AC-005-1 |
| `src/storage/prefs.test.ts` | T02: prefs: parsePrefs returns defaults for JSON that is not a plain object | L2, S-7 | — |
| `src/storage/prefs.test.ts` | T03: prefs: parsePrefs replaces each invalid field independently | L2, S-7 | AC-005-1, AC-005-6 |
| `src/storage/prefs.test.ts` | T04: prefs: parsePrefs keeps valid fields and ignores unknown ones | L2, S-7 | AC-005-6 |
| `src/storage/prefs.test.ts` | T05: prefs: serializePrefs round-trips every valid Prefs | L3, FR-01 | AC-005-1, AC-005-6 |
| `src/storage/prefs.test.ts` | T06: prefs: parsePrefs never throws on hostile input | L2 | AC-005-1 |
| `src/storage/prefs.test.ts` | T07: prefs: normalizePrefs applies the same field rules to values | L2, FR-01 | — |
| `src/storage/store.test.ts` | T08: store: a working storage is probed, loaded and reports saving | L4, L5, ST1 | AC-005-1, AC-005-6 |
| `src/storage/store.test.ts` | T09: store: save writes the versioned key and round-trips through jsdom localStorage | L3, L4, ST4 | AC-005-1, AC-005-6 |
| `src/storage/store.test.ts` | T10: store: null or undefined storage is unavailable from start-up | L5, L6, ST2, ST7, S-1 | AC-005-5 |
| `src/storage/store.test.ts` | T11: store: a probe or initial read that fails makes the store unavailable | L4, L5, ST3, S-3, S-4, S-5 | AC-005-4, AC-005-5 |
| `src/storage/store.test.ts` | T12: store: a later write that throws demotes to failed for the rest of the page | L6, ST4, ST5, ST6, S-6, S-8 | AC-005-4, AC-005-5 |
| `src/storage/store.test.ts` | T13: store: the memory store keeps values for the page and never claims saving | L6, FR-04, S-8 | AC-005-5 |
| `src/storage/store.test.ts` | T14: store: only getItem, setItem and removeItem on the two known keys are ever called | L4 | — |
| `src/storage/store.test.ts` | T15: store: getBrowserStorage returns localStorage, or null when absent or when access throws | L5, S-1, S-2 | AC-005-5 |
| `src/app/session.storage.test.ts` | T16: session+store: a new session applies stored best, mode and volume | L8, L9, SS1, FR-05 | AC-005-6, AC-005-1 |
| `src/app/session.storage.test.ts` | T17: session+store: a new best is saved before the tick returns and survives a new session | L7, L8, SS2 | AC-005-1 |
| `src/app/session.storage.test.ts` | T18: session+store: ticks that do not raise best, start and restart never write | L7, SS3, SS6 | AC-005-1 |
| `src/app/session.storage.test.ts` | T19: session+store: music and volume changes save at once and are restored | L7, L8, SS4, SS5, SS6 | AC-005-6 |
| `src/app/session.storage.test.ts` | T20: session+store: a failed write raises failed in the snapshot and play continues | L6, L9, ST5, SS7, S-6 | AC-005-4, AC-005-5 |
| `src/app/session.storage.test.ts` | T21: session+store: unavailable storage keeps Game Over, Restart, best and preferences for the page | L11, ST3, S-3 | AC-005-5 |
| `src/app/session.storage.test.ts` | T22: session+store: snapshots with broken storage equal those with working storage | L11, FR-09 | AC-005-5 |
| `src/app/session.storage.test.ts` | T23: session+store: a session without a store is page-only and unavailable | L9, FR-07 | AC-005-4 |
| `src/ui/StorageNotice.test.tsx` | T24: StorageNotice: shown for unavailable, failed and unknown status with the required wording | L10, FR-08 | AC-005-4 |
| `src/ui/StorageNotice.test.tsx` | T25: StorageNotice: absent while saving works | L10, SS7 | AC-005-4 |
| `src/ui/App.storage.test.tsx` | T26: App+storage: a new best is saved and shown after reopening | L7, L8, L10 | AC-005-1 |
| `src/ui/App.storage.test.tsx` | T27: App+storage: music mode and volume are restored to the controls and the audio port after reopening | L8, SS1, SS4, SS5 | AC-005-6 |
| `src/ui/App.storage.test.tsx` | T28: App+storage: unavailable storage shows the notice and play, Game Over and Restart keep page values | L10, L11, S-3 | AC-005-4, AC-005-5 |
| `src/ui/App.storage.test.tsx` | T29: App+storage: a write failure during play raises the notice without interrupting the game | L6, L10, SS7, S-6 | AC-005-4, AC-005-5 |
| `src/ui/App.storage.test.tsx` | T30: App: default wiring uses browser storage and shows the notice only when saving fails | L5, L8, L10, FR-10, S-1, S-3 | AC-005-1, AC-005-6, AC-005-4 |
| `src/storage/storage.boundary.test.ts` | T31: boundary: storage source inventory is exact and imports stay inside storage and the audio port | L12, FR-11 | — |
| `src/storage/storage.boundary.test.ts` | T32: boundary: storage sources contain no network, file, timer, clock, DOM or console tokens | L4, L12 | — |
| `src/storage/storage.boundary.test.ts` | T33: boundary: localStorage is named only by the store; the fake is test-only; App and session use the store | L1, L12, FR-10 | — |
| `src/testInventory.test.ts` | T34: inventory: automated tests cover steering and scoring, lives and respawning, Game Over and Restart, and local saving with its failure path | L13, FR-12 | AC-006-2 |

## 8. Gate status

All five required commands were run from the repository root and passed on the final implementation:

| Command | Exit | Result |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.json` | 0 | Strict typecheck passed (tests included) |
| `npx vitest run src/storage/prefs.test.ts src/storage/store.test.ts src/storage/storage.boundary.test.ts src/app/session.storage.test.ts src/ui/StorageNotice.test.tsx src/ui/App.storage.test.tsx src/testInventory.test.ts` | 0 | 7 files, 34 tests passed |
| `npx vitest run src/loop/loop.test.ts src/input/intent.test.ts src/input/controller.test.ts src/render/viewport.test.ts src/render/particles.test.ts src/render/renderer.test.ts src/audio/port.test.ts src/app/session.test.ts src/ui/GameCanvas.test.tsx src/ui/components.test.tsx src/ui/App.test.tsx src/starter.test.tsx src/shell.boundary.test.ts` | 0 | 13 files, 64 tests passed |
| `npx vitest run src/game/rng.test.ts src/game/steering.test.ts src/game/snake.test.ts src/game/collision.test.ts src/game/spawn.test.ts src/game/ai.test.ts src/game/rules.test.ts src/game/world.test.ts src/game/boundary.test.ts` | 0 | 9 files, 57 tests passed |
| `npx vitest run` | 0 | 29 files, 155 tests passed |

Observed final suite output: `Test Files 29 passed (29)`; `Tests 155 passed (155)`; duration 10.40s. No skipped tests. jsdom emits its existing unsupported canvas getContext diagnostic in default-wiring tests; these tests pass and no dependency or global setup was changed.

Initial repair runs: typecheck exited 2 because a new script-level loader name collided with the frozen boundary test; adding `export {}` made the new boundary file a module. The first W03 test run exited 1 (33 passed) because T29 initially omitted the frozen HUD's `(new!)` suffix from its exact expected text; the assertion now verifies `Best: 20 (new!)` and snapshot best 20. Subsequent complete gate commands all exit 0. No predecessor assertion was weakened.

Additional checks: `git diff --check` passes. Changed paths are exactly the eleven owned paths and four reopened files. All other tracked files, including package/config/lock files and predecessor sources/tests/reports, match the initial clean checkout. FA-2's diff is exactly one added property on one line. Boundary tests enforce import sets and frozen browser-token counts.

Builder acceptance commands: PASS. Independent checker/auditor reconciliation, hidden tests and final owner signoff are not claimed as builder-executed checks. Hidden-test files were not read or authored.

## 9. Deferrals (§15, by wave id)

No in-scope W03 deferrals. Existing future scope remains:

- W04: audible Web Audio playback at restored settings; `journeys.test.tsx` including audible journey 2; release scans, compact-asset budget and route evidence; W04 audio availability/unlock frontier edits.
- Launch: real-browser reload persistence and private/blocked-storage play/notice checks, pending as specified (no browser acts during build acceptance).

## 10. Spec-coverage gaps

None. All five claimed ACs have executable evidence; REQ-005 is implemented, and REQ-006's AC-006-2 inventory is delivered.

## 11. Deviations

No shipped behavior or scope deviations. Raw-source checks use loader C (non-literal `node:fs` import), as specified. T29 verifies the numeric best and the existing HUD's complete `Best: 20 (new!)` text; the preserved W02 suffix is not removed. The report notes the supplied contract's already-approved amendment metadata without modifying it.

## 12. Graph reconciliation inputs

- New cluster: local_preferences; new bricks: prefs and store. Modified bricks: session, StorageNotice, App.
- Store state: `current: Prefs`, `status: saving | unavailable | failed`; snapshot mirrors status. Existing session best/mode/volume remain session-owned and are initialized from store.load().
- ST1–ST7 coverage: ST1 T08/T09; ST2 T10; ST3 T11/T21; ST4 T09/T12; ST5 T12/T20; ST6 T12; ST7 T10/T11.
- SS1–SS7 coverage: SS1 T16/T27; SS2 T17/T18; SS3 T18; SS4 T19/T27; SS5 T19/T27; SS6 T18/T19; SS7 T20/T25/T29. All 14 transitions covered.
- Trouble S-1…S-8: T10/T15/T30; T15; T11/T21/T28/T30; T11; T11; T12/T20/T29; T01–T04/T06/T07; T12/T13 respectively. All eight covered.
- Effects: getItem/setItem/removeItem only; each has success and failure tests. No retries after failure. load/status perform no storage calls. Probe cleanup is best effort.
- Durable key: `glow-snake-arcade/v1`; transient key: `glow-snake-arcade/probe`, value `1`.
- Imports added: prefs→audio/port, store→prefs, session→store, StorageNotice→store (type only), App→store. Fake imports are test-only. No deep game imports in shipped additions.
- New package dependencies: none. No network, file, timer, clock, logging or Web Audio effects added. Observability is typed store status and save result.

## 13. Complexity ledger, actual versus planned

| Metric | Planned delta | Actual delta |
|---|---:|---:|
| Clusters | 1 | 1 |
| New bricks | 2 | 2 |
| Modified bricks | 3 | 3 |
| Package dependency edges | 0 | 0 |
| Public interface groups | 2 | 2 |
| Store state variables (plus mirrored snapshot) | 2 | 2 |
| Transitions | 14 | 14 |
| Effects | 1 | 1 |
| External systems | 1 | 1 |
| Durable artifacts | 1 | 1 |
| Failure modes | 8 | 8 |
| Graph depth | +1 | +1 |

Primary complexity axis: storage. Baseline remains the spec's two clusters, 23 bricks and six public interfaces; resulting totals are three clusters, 25 bricks and eight public interface groups. The one storage effect contains the probe/read/write/remove operations over two keys. No unplanned capability or dependency was introduced.
