# How Glow Snake Arcade was built: metrics

Glow Snake Arcade was built by [Monel](#who-built-it) from a short written request (about 200 words), in **Fast mode**: after the owner approved the requirements and the build plan, Monel wrote the specifications, held-out acceptance tests and code, checked and repaired its own work, and accepted each part when every check passed.

Every number below comes from Monel's run records. Values are measured from those records, except the cost, which is an estimate from token counts and published API prices.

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
| Code | **4,640 lines** in 86 files: game 1,529 lines (48 files: TypeScript 1,316, TSX 165, CSS 48) and tests 3,111 lines (38 files). Non-blank lines in `src/` and `tests/`; config and lock files excluded |
| Model sessions | 51 (42 coding-agent sessions, 9 API calls) |
| Total tokens | **50.4 million** (1.2M uncached input, 2.8M cache writes, 45.3M cache reads, 1.2M output) |
| Estimated cost at API list prices | **about $66** ([how this is estimated](#cost-estimate)) |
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

| Model | Sessions | Uncached input | Cache writes | Cache reads | Output | Total |
|---|---|---|---|---|---|---|
| Claude Opus 5.5: assessment, architecture, planning, specs, acceptance tests, diagnosis | 23 | 740 | 2,761,160 | 36,006,638 | 1,000,544 | 39,769,082 |
| GPT-6 Astra: code | 4 | 326,619 | 0 | 6,734,208 | 107,884 | 7,168,711 |
| GPT-6.1 Terra: spec audits | 15 | 655,725 | 0 | 2,560,384 | 30,470 | 3,246,579 |
| GPT-6.1 Sol: requirements and chat | 9 | 173,400 | 0 | 1,195 | 18,852 | 193,447 |
| **Total** | **51** | **1,156,484** | **2,761,160** | **45,302,425** | **1,157,750** | **50,377,819** |

Output includes reasoning tokens. Cache reads are repeated context, such as the specification and the repository, re-read on each turn of a session.

## Cost estimate

The Claude Code and Codex sessions ran on subscription plans, so there is no per-run bill for them. To give a comparable figure, the tokens above are priced at the published standard API list prices (30 November 2026, per million tokens):

| Model | Uncached input | Cache write | Cache read | Output | Estimated cost |
|---|---|---|---|---|---|
| Claude Opus 5.5 | $4.00 | $8.00 (1-hour cache) | $0.20 | $20.00 | $49.30 |
| GPT-6 Astra | $10.00 | — | $1.00 | $50.00 | $15.39 |
| GPT-6.1 Terra | $1.00 | — | $0.05 | $5.00 | $0.94 |
| GPT-6.1 Sol | billed through the API | | | | $0.54 |
| **Total** | | | | | **about $66** |

This is an approximation. It assumes standard-tier pricing, with no batch, priority or volume discounts. All Codex requests were under the 272K-token long-context threshold.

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
