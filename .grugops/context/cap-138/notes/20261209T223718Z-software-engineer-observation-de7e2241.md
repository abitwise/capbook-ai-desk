---
id: 20261209T223718Z-software-engineer-observation-de7e2241
kind: observation
by: software-engineer
at: 2026-12-09T22:37:18.497Z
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
  - 20261209T222952Z-orchestrator-decision-9ee91abd
  - 20261209T211257Z-software-engineer-observation-fc31278d
  - branch:grugops/ticket-to-pr-CAP-138
supersedes: 
seal: sha256:805e9d0b1d70882c6e8e14cc7769425295f4177206002e75bb5d96021f383c40
---

# Software Engineer (cap138-dev, resumed): STOPPED again by the owner (machine noise). Two single-worker base gate runs done and green; no edit, no commit; heavy overlap answered; lock now held by the Orchestrator

Software Engineer (mid), task cap138-dev (resumed), 2026-12-09. Plan: tech-lead decision 0e636550. Earlier report: fc31278d (25 alone runs, criterion 1, valid and reused). Rulings read: ae6bfbfd (`--maxWorkers=1`, 5400 s) and 9ee91abd (`taskset -c 0`, added while I ran). Branch `grugops/ticket-to-pr-CAP-138` is still at 0bb05a4d, worktree `/tmp/capdesk-cap138` clean, no edit, no commit. Scratch `/tmp/capdesk-cap138-runs` (new: `gate1w/`, `overlap.mjs`, `phaseB1.sh`, `light-ge2500-1w.tsv`).

## What stopped it
At 22:35:59Z my phase script `phaseB1.sh` (pid 2275407) and its vitest tree, in base gate run 3 (started 22:26:12Z, about 10 min in), were killed by the user (message in my session: "sorry i killed your runs due to config change in vitest"; I found no vitest.config.ts change: `git diff 0bb05a4d HEAD` touches AGENTS.md and planning files only). The same second the suite lock was replaced by a lock whose owner file reads: "CAP-138 STOPPED by the owner (2026-12-09, machine noise): no test runs on this machine until the owner says go. Held by the Orchestrator. Do not run; stop and report." My EXIT trap did not run on the kill, and the lock was no longer mine. I did not touch it and ran nothing after it. `pgrep` shows no vitest, no sampler and no phaseB1 of mine. Base run 3 left no JSON (killed before the reporter wrote it); `gate1w/base3.log` is a partial log, and `gate1w/load-base3.log` has 39 samples.

## Lock holds (all by me)
- B1: taken 21:14:00Z (owner file "context cap-138 (task cap138-dev, resumed), phase B1"), ended by the owner's replacement at 22:35:59Z. One hold, no foreign vitest at any run start (`gate1w/foreign-base{1,2,3}.log` empty).
- Earlier holds are in fc31278d.

## Pin switch (ruling 9ee91abd)
The Orchestrator pinned phaseB1 and its descendants to CPU 0 with `taskset -a -p -c 0` at about 21:58Z, without a restart. So base1 (21:14:00 to 21:50:06Z) was single-worker and NOT pinned; base2 (21:50:06 to 22:26:12Z) was unpinned for about its first 8 min and pinned for the rest; base3 (killed) ran pinned from its start (affinity mask 1 on the vitest pid and its worker, read at 22:35Z). The 25 alone runs and the old parallel base1 ran before either ruling.

## Criterion 2 / 4 (partial): base gate-form runs, `--maxWorkers=1` (the "under load" term)
Form: `timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/gate1w/baseN.json`, Node v26.14.0, npm 11.21.3, the base 0bb05a4d, with the 15 s load sampler.
- base1 (1w, unpinned): exit 0, 323 files, 8804 tests, 8804 passed, N = 0, no guard line, skip registry exit 0 ("No findings."), 0 timeout lines. Wall 2166 s (vitest Duration 2165.56 s). Load 1-min at start 1.96, mid 1.20, end 1.45, max sampled 2.89.
- base2 (1w, pinned from about 21:58Z): same counts and checks, exit 0, N = 0, registry clean, 0 timeout lines. Wall 2166 s (vitest Duration 2165.49 s). Load start 1.42, mid 1.29, end 1.37, max 3.02. The two walls agree to 0.1 s: the single-worker run is dominated by the 17 heavy files (about 1595 s of the 2083 s file-time sum), which are the same either way, and the pin did not move it. Hosted macOS vitest was 2658 s (run 48383898881).
- base3: not completed (killed). The 3-run requirement of criterion 2 has 2 single-worker runs (plus the old parallel run of fc31278d, which is superseded). The hosted maxima carry the load term in the CAP-112 sum, as ae6bfbfd says.

Per case, ms, single-worker base runs (joined by file and full title; all passed):

| E | Case | base1 | base2 | alone max (fc31278d) | hosted max (run 1, 48383898881) |
|---|------|-------|-------|----------------------|-------------------------------|
| E-1 | cap008-doctor-qe2.test.ts:180 | 563 | 548 | 535 | 2641 |
| E-2 | compute.test.ts:377 | 316 | 303 | 317 | 2519 |
| E-3 | compute.test.ts:749 | 265 | 263 | 259 | 2776 |
| E-4 wide header | positions-import-input.test.ts:225 | 513 | 566 | 399 | 1913 (run 4) |
| E-4 count mismatch | same | 427 | 425 | 338 | 2687 |
| E-5 | positions-import-input.test.ts:262 | 468 | 459 | 444 | 4678 |
| E-6 | store.test.ts:263 | 151 | 155 | 152 | 2916 |
| E-7 | compute.test.ts:467 | 262 | 261 | 256 | 2888 (run 3) |
| E-8 | doctor.test.ts:439 | 432 | 425 | 429 | 3217 (run 4) |
| E-9 | doctor.test.ts:484 | 388 | 393 | 413 | 2572 (run 3) |

## T per call, the CAP-112 criterion 3 sum (the data in hand; no run is missing for it to change)
T = the larger of 4 x alone max and 2 x max under load, rounded up to the next 5000, at least 10000. Alone max is at most 535 ms (4 x = 2140). The single-worker local maxima are at most 566 ms, far below the hosted ones, so the max under load is the hosted maximum of the ticket's table (no later hosted run on main exists, per 0e636550; I did not re-check `gh run list`). 2 x hosted: E-1 5282, E-2 5038, E-3 5552, E-4 5374 (count mismatch; wide header 1913, 3826), E-5 9356, E-6 5832, E-7 5776, E-8 6434, E-9 5144. All round up to 10000. **T = 10_000 for all nine**, as 0e636550 expected. None is above 60000. This is a worked result from recorded data, not a run result.

## The heavy-overlap answer (asked on the first full run)
Yes, the CLI `--maxWorkers=1` overrides the heavy project's own `maxWorkers: 2`. From the per-file `startTime` and `endTime` in `gate1w/base1.json` and `base2.json` (`node overlap.mjs <json> vitest.config.ts`): at most 1 file ran at a time in the whole run, 1 heavy file at a time, 0 overlapping heavy pairs of 17 (the old parallel run had 2 heavy at once, 16 overlapping pairs, and 23 light files at once). Same in both runs.

Second observation, unexpected: with `--maxWorkers=1` the 17 heavy files ran FIRST (21:14:01 to 21:41:03Z in base1), and then the 306 light files (to 21:50:05Z). The config comment says heavy runs "after every light file has finished (groupOrder 1)". That is what the old parallel run showed (heavy window began after the last light file ended). With one worker, the order is reversed. I did not find out why, and no test failed on it. It is a finding for the Orchestrator, not for this ticket.

## Survey of light cases of 2500 ms or more (partial, UNKNOWN - verify)
In the single-worker runs, 128 (base1) and 129 (base2) cases reached 2500 ms, 30 and 31 of them in light files (heavy files are the rest). I did not run the AST join against declared timeouts (the plan says it is a report item, and the runs stopped). The raw rows are in `/tmp/capdesk-cap138-runs/light-ge2500-1w.tsv` (61 lines). The top ones are core/book/lock.test.ts (15002 ms), cli/cap008-doctor-qe3.test.ts and cap008-read-timeout.test.ts (10.2 s), cli/policy-parse-work.test.ts (8.7 s), writer-qe-gaps (7.9 s). I expect those to declare timeouts (they were not in the hosted 87-row list as undeclared), but did not verify. Single-worker times are not the hosted macOS times, so this list is not the CAP-138 survey of record.

## Not done (plan T3 base run 3, T5 to T8)
No third single-worker base run, no edit and no commit of E-1 to E-9, no Prettier or ESLint check, no hang check on E-5, no candidate gate-form run, no `npm test`, no lint, typecheck or build, no diff checks. The 25 alone runs were not repeated under `taskset -c 0` (ruling 9ee91abd, which says single-file runs are pinned too); pinning can only lengthen them, and the alone max would need to pass 2500 ms to move any T. The remaining work, for a re-dispatch when the owner says go: the edits (apply-edit.mjs), the hang check, the candidate gate-form run and `npm test` (each under `taskset -c 0 ... --maxWorkers=1`, about 36 min each by these runs), the survey, and a base run 3 only if the owner still wants criterion 2's three runs (it cannot change any T: hosted maxima dominate).

## Planning state
Ticket stays In Development (no board change by me). Planning commit with this note on `grugops/planning`; not fast-forwarded to main.

Not checked: everything under "Not done", the light-case survey (UNKNOWN - verify), a later hosted run on main, and the cause of the heavy-first ordering under one worker.
