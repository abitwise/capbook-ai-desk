---
id: 20261219T122652Z-tech-lead-decision-cdf5a99e
kind: decision
by: tech-lead
at: 2026-12-19T12:26:52.463Z
verified_by: 
confidence: medium
refs:
  - CAP-028
  - CAP-046
  - CAP-173
  - CAP-150
  - CAP-155
  - CAP-156
  - CAP-157
  - CAP-027
  - CAP-029
  - CAP-031
  - CAP-164
  - CAP-123
  - ADR-0016
  - ADR-0035
  - ADR-0001
  - NFR-15
  - 9c37ccca
  - d8e65a19
supersedes: 
seal: sha256:b8c7899d9afc7b6d2dc211249c48da8521b39cc4a6e6fed53f45d1ce59c60166
---

Plan to cut the cost of the heavy render cases (task render-heap-tl, 2026-12-19). Read at planning 41ec50e4, `main` 6acd2ce2, CAP-028 at bbe714ab. Sources: hosted logs of 10 `main` runs, the job times of the last 25, and the batch 55 gate record. No test was run. Every saving and projection below is an estimate, `UNKNOWN - verify`.

## Answer

1. **Cut one new test-only ticket now:** `render-heap` builds each fixture once, in a plain child, as CAP-152 did for four other files. Start it when CAP-028 is on `main`, and land it before CAP-173's heavy case. It saves about 1 min on macOS and about 110 s in the local gate.
2. **That does not solve the problem.** 69% of the file on macOS is the 14 render children (502 of 728 s). The criteria require nine of them. The other five, (d) and the text-mode runs, came with a Security fix and the plans, and dropping one removes assertions. CAP-155 to CAP-157 do not solve it either: CI starts with an empty cache (ADR-0035 §1.2).
3. **At risk from CAP-173 on.** A slow macOS leg then passes 60 min, the review trigger in ADR-0016. The first case that can pass 75 is the next pack builder after it, CAP-027 or CAP-029.
4. **CAP-028 need not wait.** But with it, ADR-0016's own sizing rule gives a limit of 80 min, not 75.
5. **The owner has four questions** (below). The first two are worth asking now.

## Where the time goes

Batch 55, seconds:

| | macOS | Linux | Local gate |
|---|---|---|---|
| `render-heap`, whole file | 728 | 428 | 768 |
| its 14 children | 502 | 285 | 543 |
| of these, the 4 text-mode runs | 143 | 82 | 159 |
| building and checking fixtures | 226 | 143 | 225 |
| light tests, wall | 1475 | 371 | not split out |
| all heavy files, sum | 3320 | 2067 | not split out |

- **One second saved in a heavy file is half a second on a hosted leg** (two heavy files run at once) and a full second in the local gate.
- **Batch 55 had a slow macOS runner.** The other 19 heavy files took 1.30 times their batch 54 time. Of the 11 min rise, the CAP-046 cases explain about 3 and runner speed in the heavy files about 5. Over the last 25 runs the macOS job took 22 to 55 min. Batch 55 is close to the slowest heavy speed seen, so I plan on it.
- **The largest single build is elsewhere:** the second builder in `positions-import-heap` takes 321 s on macOS and 175 s on Linux, more than all fixture work in `render-heap`.

## When the leg is at risk

Projected macOS leg at batch 55 speed, with no saving. The landing order is my assumption. Growth in light tests is not included. The slowest light phase seen would add about 3 min.

| After | macOS leg, min | Local gate, s |
|---|---|---|
| Batch 55, measured | 54.2 | 2829 |
| CAP-028 (f) | 57.5 | 3250 |
| CAP-173 | 61.5 to 64.8 | 3750 to 4170 |
| CAP-031 | 63.5 to 68.8 | 4010 to 4680 |
| CAP-164 | 64.3 to 71.0 | 4110 to 4880 |
| CAP-027 | 67.6 to 85.6 | 4530 to 5800 |
| CAP-029 | 72.1 to 100.2 | 4950 to 6720 |

- **How it was scaled:** (f) took 176 s in a run where the rest of the file took 320 s. CAP-173 and CAP-031 use their plans' figures. CAP-164 (60 to 120 s), CAP-027 and CAP-029 (250 to 550 s each) are my guesses: they have no plan yet.
- **The local gate reaches its 5400 s kill bound at about the same point.** The machine also matters: the first gate of batch 54 ran 4081 s, the passing one 2141 s.
- **The 1200 s target for the per-ticket gate is out of reach:** `render-heap` alone needs 768 s, and about 1190 s with (f).

## Order of work

| # | What | Carried by | macOS leg | Linux leg | Local gate |
|---|---|---|---|---|---|
| 1 | Each fixture once, in a plain child | **New ticket**, after CAP-028, before CAP-173 T7 | -1.0 min | -0.7 min | -110 s |
| 2 | CAP-173's heavy case on those builders | CAP-173 T7 | in its estimate | same | same |
| 3 | The fixture cache as planned | CAP-162, CAP-155, CAP-156, unchanged | under -0.5 min | under -0.5 min | T2 about -20 s; T1 by their own estimates |
| 4 | `render-heap` on the cache | A second new ticket, after CAP-155 | with 3, about -0.5 min | with 3, about -0.4 min | T1 about -70 s |

CAP-157 saves nothing on a hosted leg or in T2: no other file uses its two books. It still saves about 165 s in T1.

**Why new tickets.** CAP-155's criteria fix its four files, so adding this one would change a criterion. CAP-152 is already with the owner for acceptance.

## Ticket 1: dev tasks

Only `test/cli/render-heap.test.ts`. **Mid, sum 3** (F1 0, F2 0, F3 2 for test integrity, F4 0 with CAP-152 as precedent, F5 1, F6 0; rules 4 and 7). Adapter `grugops-software-engineer-mid`. Re-check the score when the ticket is cut.

- **T1 `fullUnknowns`.** Today it builds the same 16 MiB text in the test worker for (a) and (c), and CAP-028 adds (f). Build it once per file in a builder child and copy the file into each book. About -50 s on macOS.
- **T2 case (b).** Its master and positions are built and counted several times in the worker. Move them to a builder child that counts each size once. About -45 s.
- **T3 `BUILDER_A` and `BUILDER_E`.** Use the memoised `count` that `positions-diff-heap.test.ts` has on `main`. About -25 s, the least certain figure.

Tests:
- Given base and candidate, when the file runs, then the sha256 of every fixture file outside `.git/` and the ledger is equal, and so are the number of tests, the number of 1536 MiB children, their commands and their exit codes.
- Given each bound check, when the builder's reported count is raised past its limit, then that case fails.
- Given the diff, then every `expect` is still there with the same bound. Only where its value is computed changes. No timeout, kill timer or heap cap changes.
- If the local saving is under 55 s, the ticket comes back to the Tech Lead.

QE/E2E can approve the edits, because they loosen nothing. No criterion, ADR, CI or `vitest.config.ts` change.

## Questions for the owner

**Q1. Raise the job limit from 75 to 80 min when CAP-028 merges?** Recommended. ADR-0016's rule is the projected worst job times 1.35: 57.5 x 1.35 = 77.6, rounded up to 80. It saves no time; it stops a slow runner from killing a good run. Changes `ci.yml`, one bound in `test/ci/workflow.test.ts`, and ADR-0016. With CAP-173 the same rule gives 85 to 90.

**Q2. May `positions-import-heap` place its starting book by hand?** Recommended: it is the largest single saving. About -2.3 min on macOS, -1.3 min on Linux and -135 s in the local gate. It changes CAP-123 criteria 1 and 2, which say the book is built through `storeScopedVersion`. The import is still measured at the same size, and `parse-work-write` still tests that writer at its bound. You left this out on 2026-12-14 (61c2e70f), before these cases existed. With a yes, CAP-157 shrinks and needs a re-plan.

**Q3. For pack builders, may one `show` child stand for all record kinds that read the same files?** In CAP-173, three kinds run the same computation. One child instead of three saves about 0.8 min on macOS. The cost: a memory fault in one kind's own text step would go unmeasured. Changes CAP-173 criterion 8, and CAP-027 criterion 16 and CAP-029 criterion 7 if it applies there. Needed before CAP-173's heavy case is written; a no costs only the time.

**Q4. Run macOS as two jobs, light and heavy?** Recommended as the next step if the hosted run with CAP-173 passes 60 min. It must be in place before CAP-027 or CAP-029 lands. Today the jobs would take about 26 and 29 min. It is the only option here that gives lasting room. Changes `ci.yml`, ADR-0016, ADR-0035 ("a full `npm test` on both legs"), AGENTS.md, `check-test-totals.mjs` and `workflow.test.ts`. The Architect must first settle two points: coverage of a half run against the 80% threshold, and that the skip guard still counts every skip.

## Splitting the file

**Not now: it saves nothing** in the local gate, which runs one file at a time, or on a hosted leg, where two heavy files already fill both workers. It starts to matter when `render-heap` outlasts all other heavy files together, about 2600 s on macOS. CAP-164 could just reach that, and CAP-027 could pass it. So put the first pack builder's case after CAP-173 in its own file. That edits `HEAVY_TEST_FILES` in `vitest.config.ts`, so the owner decides, and that ticket's gate runs all five calibration files.

## Dropped

- **Merging children:** each command still parses its own files, so it saves only Node start-up, about 1 s each.
- **Dropping the text-mode runs:** -1.2 min on macOS, but it removes assertions. Case (b)'s is the weakest, with a 595-byte block.
- **Dropping `stale` or `inbox` runs:** CAP-046 criterion 16 requires them.
- **A third heavy worker:** changes `vitest.config.ts` and ADR-0001. Three children near 1.5 GiB each may not fit the macOS runner; not measured.
- **Keeping the cache between CI runs:** changes ADR-0035. CI would no longer rebuild every fixture, which is its safety role.

## Also seen, not planned

The light tests are 45% of the macOS leg (1475 s, against 371 s on Linux). 40 of the 420 files hold half of that time, led by `render-golden` (133 s), `doctor` (90 s) and `cap129-command-listings` (89 s). Cutting the light files' summed time by about 6% would save as much as steps 1, 3 and 4 together.

## Next

- **BA/PM:** cut ticket 1 now and ticket 4 behind CAP-155.
- **Orchestrator:** put Q1 to Q3 to the owner. Dispatch ticket 1 when CAP-028 is on `main`. After the first hosted run with CAP-173, compare the macOS job with 60 min and, if it is over, ask Q4.
