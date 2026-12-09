---
id: 20261209T211257Z-software-engineer-observation-fc31278d
kind: observation
by: software-engineer
at: 2026-12-09T21:12:57.577Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - CAP-112
  - CAP-137
  - ADR-0001
  - gf-arch72
  - 20261209T202225Z-tech-lead-decision-0e636550
  - 20261209T203951Z-orchestrator-decision-ae6bfbfd
  - branch:grugops/ticket-to-pr-CAP-138
supersedes: 
seal: sha256:6eda186de70520a786059900e6652205835fe996d35cd1e955b6a704f1c91263
---

# Software Engineer (cap138-dev): STOPPED by the owner mid phase A. No edit made, no commit on the CAP-138 branch. Alone runs (25) and base gate run 1 done. Lock now held by the Orchestrator

Software Engineer (mid), task cap138-dev, 2026-12-09. Plan: tech-lead decision 0e636550. Branch `grugops/ticket-to-pr-CAP-138`, worktree `/tmp/capdesk-cap138`, cut from local main 0bb05a4d, still at 0bb05a4d, clean. Scratch `/tmp/capdesk-cap138-runs`.

## What stopped it
At 20:49:19Z the suite lock directory was replaced by a lock whose owner file reads: "context cap-138 STOPPED by the owner (2026-12-09, option b): no full-suite run under the old parallel settings. Held by the Orchestrator until a new engineer is dispatched with --maxWorkers=1 (AGENTS.md, note ae6bfbfd). Do not run; stop and report." My phase script and base gate run 2 (started 20:47:32Z) died at that moment; base2.log stops at 20:49. I did not touch that lock and ran nothing after it. I killed my orphaned load sampler (pids 2107276 and 2107279). `pgrep -af 'vitest|loadavg'` shows nothing of mine now.

## Setup (c1, T1)
- Node v26.14.0 (nvm, first on PATH), npm 11.21.3, `Linux oeselg-dev 7.0.0-42-generic #42-Ubuntu SMP PREEMPT_DYNAMIC Thu Oct 15 08:06:44 UTC 2026 x86_64`. `npm ci --ignore-scripts` in the worktree.
- Base: local main 0bb05a4d; `git diff 755d5338 HEAD -- test` and `git diff 58235d4b HEAD -- test` are empty (0bb05a4d differs from 58235d4b only in planning state). All 9 call lines, close lines and old texts match the ticket's Scope; each old text occurs once in its file. No drift from the plan.
- Lock holds: phase A first taken 20:24:02Z (stopped itself at the first alone run: my foreign-vitest check matched my own shell command line, a script bug; released by the trap, nothing ran, log `phase-attempt0.log`); phase A taken 20:24:32Z to 20:26:11Z (stopped on a foreign vitest, below); phase A2 taken 20:29:37Z, alone runs done 20:31:51Z, base gate runs from 20:31:51Z, ended by the owner's lock at 20:49:19Z.

## Foreign vitest seen
At 20:26:11Z, at the start of compute.test.ts run 3, another session ran vitest in the grugops repo (`npm exec vitest run install/installer-user-edit.test.ts install/installer-special-files.test.ts install/installer-never-installed.test.ts scripts/trace-instructions.test.ts`, node from scratchpad 602776631594, plus its fork worker, pids 1901504, 1901544, 1901648). My script stopped as the plan says (stop, no wait). I then added a wait of up to 120 s for no foreign vitest and load under 4 before each alone run, and resumed (the remaining runs found none, `foreign_at_start=0` in all 25 lines of `alone/index.log`). The burst raised load only to 1.45 at the stop. Runs 1 and 2 of every file and cap008-doctor-qe2 run 3 ran before it. This is a small deviation from the plan (a bounded wait on a foreign vitest, not a stop); no run needed a redo.

## Criterion 1: alone runs at the base (complete), 5 per file, no coverage, `--reporter=json`, all rc=0
Duration of each call in ms, runs 1 to 5 (by file and full title). 1-minute load at run start 0.52 to 1.73 and at end 0.63 to 1.73 (all under 4).

| E | Call | Run 1 | 2 | 3 | 4 | 5 | Alone max |
|---|------|-------|---|---|---|---|-----------|
| E-1 | cap008-doctor-qe2.test.ts:180 | 487 | 534 | 491 | 535 | 512 | 535 |
| E-2 | compute.test.ts:377 | 298 | 317 | 311 | 295 | 299 | 317 |
| E-3 | compute.test.ts:749 | 252 | 212 | 259 | 253 | 254 | 259 |
| E-4 wide header | positions-import-input.test.ts:225 | 378 | 365 | 362 | 379 | 399 | 399 |
| E-4 count mismatch | same | 338 | 338 | 294 | 321 | 318 | 338 |
| E-5 | positions-import-input.test.ts:262 | 439 | 442 | 435 | 444 | 422 | 444 |
| E-6 | store.test.ts:263 | 149 | 140 | 152 | 148 | 149 | 152 |
| E-7 | compute.test.ts:467 | 256 | 253 | 255 | 249 | 242 | 256 |
| E-8 | doctor.test.ts:439 | 404 | 415 | 427 | 429 | 400 | 429 |
| E-9 | doctor.test.ts:484 | 385 | 413 | 372 | 351 | 374 | 413 |

The alone maxima are far under the 2500 ms line, so no T rises on the alone term.

## Criterion 2 (partial): gate-form base run 1, old parallel settings
- base1: exit 0, 323 files, 8804 tests, N = 0, no guard line, `skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 ("No findings."), wall 941 s, 0 TimeoutError lines. Load at start 1.69, mid 2.95, end 2.59 (sampled every 15 s; max sampled 22.07).
- Per case under load, base1, ms: E-1 1302, E-2 841, E-3 626, E-4 wide header 1487, E-4 count mismatch 1105, E-5 1118, E-6 355, E-7 616, E-8 941, E-9 962. All far under 5000.
- Base runs 2 and 3 were not done. The 3-run requirement of criterion 2 is open.

## Not done (the plan's T4 to T8)
No T worked through the sum for the record, no edit, no commit, no hang check, no candidate run, no `npm test`, no lint/typecheck/build. From the data so far the sum would give T = 10_000 for all nine: 4 x alone max is at most 2140 and 2 x the hosted maximum (table) is at most 9356, which rounds up to 10000. Under-load maxima so far (base1) are far below the hosted ones.

## Planning state
My planning commit 1d9e9558 (docs(plan): CAP-138 Ready for Dev to In Development) is on `grugops/planning`, not fast-forwarded to main (told not to touch main). The ticket is In Development on the board. The Orchestrator decides whether to leave it there for the --maxWorkers=1 re-dispatch.

## Findings for the Orchestrator
- No light case at 2500 ms or more without a declared timeout was checked in base1 (not completed). 159 cases reached 2500 ms or more in base1 under the parallel load; I did not run the AST join, because the remaining runs were stopped. UNKNOWN - verify.
- Script bug, mine: the foreign-vitest check used `pgrep -f vitest` and matched my own shell command line once. Fixed (match node/npx/vitest/npm comm only).

Not checked: everything after base gate run 1 (criteria 2 to 5 fully, T per call for the record, hang check, candidate gate, the 9 edits). The alone data and base1 data above stand under the old parallel settings; a --maxWorkers=1 re-run, per ae6bfbfd, changes the local under-load term and the full-run timing.
