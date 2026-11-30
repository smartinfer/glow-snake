# How Glow Snake Arcade was built: metrics

Glow Snake Arcade was built by [Monel](#who-built-it) from a short written request (about 200 words), in **Fast mode**: after the owner approved the requirements and the build plan, Monel wrote the specifications, held-out acceptance tests and code, checked and repaired its own work, and accepted each part when every check passed.

Every number below comes from Monel's run records. Values are marked **measured** (read directly from a record) or **not recorded** (no record exists; nothing is estimated in their place).

## Summary

| | |
|---|---|
| Request to approved requirements | 24 min (2 drafts; the owner changed the music direction once) |
| Approved requirements to running game | 9 h 18 min wall-clock |
| — Monel working | **3 h 23 min** (planning 13 min, construction 3 h 10 min) |
| — owner's turn | 5 h 55 min: plan review 14 min, three stops during the build 5 h 32 min (one overnight; see [Interventions](#owner-interventions)), launch 9 min |
| Parts (waves) | 4, all accepted on the first build, no rebuilds |
| Tests | 193 tests in this repository, all passing; 170 held-out acceptance tests run by Monel |
| Final checks | type check clean, full test suite, production build, real-browser launch check passed |
| Code | 4,640 lines (TypeScript 3,646, TSX 946, CSS 48) in 86 files, 38 of them test files |
| Model sessions | 51 (42 coding-agent sessions, 9 metered API calls) |
| Metered API cost | **$0.54** |
| Owner interventions after plan approval | 3 (target: 0); classified [below](#owner-interventions) |

## Who built it

| Role | Done by | Sessions |
|---|---|---|
| Request intake, scoping questions, requirements drafts, assistant chat | GPT-6.1 Sol (OpenAI API) | 9 calls |
| Technical assessment, architecture | Claude Opus 5.5 (Claude Code) | 2 |
| Splitting the work into parts (waves) | Claude Opus 5.5 (Claude Code) | 1 |
| Writing each part's specification | Claude Opus 5.5 (Claude Code) | 15 |
| Independent audit of each specification (24-point rubric) | GPT-6.1 Terra (Codex CLI) | 15 |
| Writing the held-out acceptance tests | Claude Opus 5.5 (Claude Code) | 4 |
| Writing the code | GPT-6 Astra (Codex CLI, medium reasoning) | 4 |
| Diagnosing a failed check | Claude Opus 5.5 (Claude Code) | 1 |
| Running checks, enforcing gates, accepting parts, committing | Monel (deterministic, no model) | — |
| Request, requirements approval, plan approval, 3 decisions during the build | The owner | — |

The code writer never sees the held-out acceptance tests. They are kept by Monel, not published here, and remain an independent check on the code.

## Tokens

| Model | Sessions | Input (fresh) | Input (cache) | Output |
|---|---|---|---|---|
| Claude Opus 5.5 — specs, tests, planning, diagnosis | 21 | 2,695,397 | 35,982,416 read | 963,297 |
| Claude Opus 5.5 — assessment, architecture | 2 | 66,503 | 24,222 read | 37,247 |
| GPT-6 Astra — code | 4 | 326,619 | 6,734,208 | 107,884 (4,745 reasoning) |
| GPT-6.1 Terra — spec audits | 15 | 655,725 | 2,560,384 | 30,470 (3,164 reasoning) |
| GPT-6.1 Sol — product steps and chat | 9 | 173,400 | 1,195 | 18,852 (1,254 reasoning) |
| **Total** | **51** | **3,917,644** | **45,302,425** | **1,157,750** |

"Fresh" input for Claude includes tokens written to the prompt cache. Cache reads are repeated context (the specification and repository) served from the cache at a fraction of the normal price.

**Cost.** The 9 product calls are metered and cost **$0.54** in total. The Claude Code and Codex sessions ran on flat-rate subscription plans, so they have no per-run dollar cost; their usage is given in tokens above.

## Timeline (30 November 2026, UTC)

| Time | Step | Who |
|---|---|---|
| 07:16 | Request submitted | Owner |
| 07:17 – 07:20 | Monel assessed the request and asked 8 scoping questions; owner answered | Monel, owner |
| 07:21 | Requirements draft 1 | Monel |
| 07:34 | Owner asked for ready-made licensed music instead of local music files | Owner |
| 07:36 | Requirements draft 2 | Monel |
| 07:40 | **Requirements approved** | Owner |
| 07:40 – 07:53 | Technical assessment (no questions), architecture, plan of 4 parts | Monel |
| 08:07 | **Build plan approved** | Owner |
| 08:07 – 08:51 | Part 1, game rules core: accepted | Monel |
| 08:51 – 09:43 | Part 2, playable arena: accepted after Monel found and corrected one faulty acceptance test | Monel |
| 09:43 – 10:36 | Part 3, local saving: accepted (2 owner stops, 20 min) | Monel, owner |
| 10:36 – 11:07 | Part 4 specification; stopped to ask permission to edit 6 files from parts 2–3 | Monel |
| 11:07 – 16:19 | Waiting for the owner (overnight) | — |
| 16:19 – 16:49 | Part 4, music, sound and licences: accepted | Monel |
| 16:58 | **Launched**; real-browser check passed | Owner, Monel |

## Per part

| Part | What it delivers | Monel time | Spec rounds (best score / 24) | Held-out tests | Builds | Files changed | Self-recoveries | Owner stops |
|---|---|---|---|---|---|---|---|---|
| W01 | Game rules core | 44 min | 4 (22) | 20 | 1 | 22 | 0 | 0 |
| W02 | Playable arena, all screens | 52 min | 3 (23) | 69 | 1 | 39 | 1 | 0 |
| W03 | Local saving with fallback | 33 min | 4 (23) | 35 | 1 | 15 | 0 | 2 |
| W04 | Music, sound, licences, release | 61 min | 3 + 1 re-audit (22) | 46 | 1 | 22 | 0 | 1 |
| **Total** | | **3 h 10 min** | **15** | **170** | **4** | | **1** | **3** |

Where the time went: writing and auditing specifications 96 min, writing acceptance tests 48 min, writing code 43 min, checks and repair 3 min.

**Self-recovery (W02).** One acceptance test out of 69 failed. Monel diagnosed it as a faulty test rather than faulty code, corrected the test, proved the correction against both the real build and a deliberately broken copy, and re-ran all 69 to a pass. No owner involvement.

## Owner interventions

The target for a Fast-mode build is zero routine interventions after the plan is approved. This build needed three:

| # | Part | What Monel asked | Classification |
|---|---|---|---|
| 1 | W03 | Permission to edit 4 files accepted in part 2 | Routine: the edits were narrow and fully covered by tests |
| 2 | W03 | Approve the part 3 specification | Monel defect: the specification had passed, but a missing score stopped the automatic hand-off |
| 3 | W04 | Permission to edit 6 files accepted in parts 2–3 | Routine: exact, tested edits to switch the sound on |

All three are being fixed in Monel: narrow, test-covered edits to earlier parts will proceed automatically in Fast mode, and the missing-score defect is corrected. With those fixes this build would have run without stopping after the plan was approved.

## Not recorded

- Owner hands-on time, as opposed to waiting time.
- Per-session dollar cost for subscription-plan sessions (tokens are given instead).
- Runtime performance and load. Only a static production build and a real-browser launch check were run.
