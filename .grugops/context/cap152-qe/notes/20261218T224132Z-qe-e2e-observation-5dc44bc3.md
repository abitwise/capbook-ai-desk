---
id: 20261218T224132Z-qe-e2e-observation-5dc44bc3
kind: observation
by: qe-e2e
at: 2026-12-18T22:41:32.467Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - NFR-15
  - ADR-0001
  - ea8050cf
  - 0bf5db89
  - 74fe798f
  - 60144f04
  - c139be65
  - 92e7def0
supersedes: 
seal: sha256:66380e88bf34abfe6c93fff32f2e11c293d23bdf0435230c1dbeb0d2b70a23b5
---

**QE verdict on CAP-152: PASS_WITH_GAPS.** No BLOCKED_NEEDS_FIX. Criteria 1 to 6 hold at ea8050cf against the branch's real base 0bf5db89, with the wording differences listed below. Criterion 7 is open except what the engineer ran (lint, typecheck, build; not repeated here).

**QE head commit: ea8050cf**, branch `grugops/qe-CAP-152`, worktree /tmp/capdesk-cap152-qe. QE added no test and made no commit, so the QE branch equals the ticket branch. No existing test line needs an edit.

## Criterion 5: faults still caught
Node 26.14.0, vitest 5.1.2, no coverage. Each run: `taskset -c 0 timeout -s KILL 1200 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1 [-t <criterion>]`. "Base" is the four test files at 0bf5db89 in the QE worktree; `src/` is identical on both sides apart from the mutant. globalSetup rebuilt `dist` from the mutated `src` on each run.

**Product mutants (QE's choice), base and candidate:**

| Mutant | File run | Base | Candidate |
|---|---|---|---|
| PM1 `parseBook` keeps every parsed document (`yaml.ts`) | instruments, whole file | RED 1 of 4: criterion 18 child SIGABRT | RED 1 of 4: same test, same expect |
| PM1 | positions-import, criterion 2 | RED: the fixture builder aborts | RED: same |
| PM1 | prices; positions-diff | survives both | survives both |
| PM4 as PM1, but keeps two documents per parse | positions-diff | RED: 1536 MiB child runs out of heap | RED: same |
| PM4 | prices, whole file | RED 1 of 2: case 2 child SIGABRT | RED 1 of 2: same |
| PM2 parse-work check off (`instruments/set.ts`) | instruments, criterion 16 | RED on the refusal `toEqual` | RED, same expect |
| PM3 wrong value stored (`prices/set.ts`) | prices, whole file | RED 2 of 2 on the sha check | RED 2 of 2, same two hashes |
| PM5 parse-work check off (`positions/store.ts`) | positions-import, criterion 2 | RED on the (b) refusal | RED, same expect |

So each of the 4 files goes red on at least one product mutant, at base and at candidate alike, and no mutant is caught at base but missed at the candidate. PM1's survival in two files is the same at base: one extra kept document still fits 1536 MiB there.

**Harness faults, candidate (plus base where a loss was possible):**

| Fault | Result |
|---|---|
| H1 instruments crit 16 master count + 1000000 | RED (145178891 > 144179200) |
| H2 prices case 2 master count + 1000000 | **PASSES**, as the engineer said: 9 M margin |
| H3 positions-import master count + 1000000 (B-E4; the engineer did not probe this file) | RED |
| H4 crit 15 `exactBytes` - 1; H5 crit 18 `unknownsMatch` false; H6 crit 23 `unknownsBytes` - 1000000 | RED, RED, RED |
| H7 prices case 1 `shaAfter` of the wrong text | RED |
| H8 positions-diff count x 0.95 | RED at both. Base: on the recount expect. Candidate: later, when the 1536 MiB child refuses the file (exit 2) |
| H9 positions-diff count x 2; H10 instruments crit 18 count x 2 | **PASS at base and at candidate** |
| H11 builder `id()` pads to 6, parent to 5 | **PASSES** (review finding 1) |
| H12 prices case 2 builder `N` one less | RED on the byte pin |

The engineer's four saved fault logs (instr16, prices1, prices2 with + 10000000, diff) support his note; I repeated only the first.

## Criteria 1 to 4 and 6
- **1, from the saved logs, not re-measured.** Walls recomputed from `summary.txt`: saved 43.04, 33.88, 8.32 and 1.88 s, total 87.12 s (floor 46 s); each file is faster. The positions-import margin is within noise (R-152-1). My probe walls are not speed evidence: other agents were using the host.
- **2.** JSON: 4, 2, 1, 2 tests on both sides, all passed, 0 skipped, 0 todo, same titles.
- **3.** 11, 2, 2 and 5 children on both sides. My own diff of every CAP-/NFR-15 result line (16, 4, 2, 7), times and maxRSS masked, is empty. Pins and the 1536 limit unchanged; `expect(` counts equal (49, 15, 10, 43).
- **4.** `heavy-files.test.ts` and `heavy-files-qe.test.ts`: 7/7, unedited. No existing timer in the diff; the new `BUILDER_KILL_MS` is 100 s inside the 120 s slot. Worst builder 10.25 s in the engineer's run, 24.0 s in mine on the busy host. Heap-cap grep: 74 to 76 lines, one more each in instruments-heap and prices-heap. No change to `test/helpers/` or `vitest.config.ts`. The prices-heap header sentence is still true.
- **6.** The diff from 0bf5db89 is exactly the 4 files. That each hunk matches the signed text rests on review c139be65; the owner signed (d264533f). No S1-only fallback.

**Criterion 1 record, completed.** It asks the note to hold every child's wall and maxRSS; 60144f04 leaves the walls and the positions-import maxRSS in the logs. Base / candidate, wall ms; maxRSS MiB:
- instruments: crit 15 dry 2575/2888; 821/754. Apply 2508/2486; 821/813. Exact 4001/4030; 1117/1115. Crit 16 dry 11606/11566; 1519/1503. Apply 11560/11501; 1516/1510. Over both 10503/10445; 1512/1513. Largest 21325/21132; 1509/1509. Crit 18 28364/28790; 1502/1496. Crit 23 dry 3082/3097; 426/430. Apply 3089/3098; 427/423. Under 4429/4373; 383/383.
- prices: case 1 12358/12313; 1528/1532. Case 2 19516/19565; 1506/1504.
- positions-diff: H1 18775/18856; 1508/1509. H2 18407/18469; 1526/1528.
- positions-import: byte dry 4901/4863; 1086/1070. Byte apply 4914/4919; 1084/1088. (b) dry 19867/19417; 1494/1434. (b) apply 19913/19928; 1492/1500. (a) apply 29248/28642; 1519/1522.

## Where the written criteria and the evidence differ (nothing reworded; owner's decision, draft 92e7def0)
1. **Criteria 1 and 3** (through the "Base" definition) and **criterion 6** name aadbce40. All evidence is against 0bf5db89. Read literally, criterion 6's command cannot give 4 files.
2. **Criterion 5, first bullet, "+ 1000000".** True for instruments crit 16 (H1) and positions-import (H3, counted in the parent, not a builder). False for prices case 2 (H2); there + 10000000 is needed.
3. **Criterion 3, "byte-identical".** The two positions-import fixture lines end in `builder N ms`, which differs on every run. The bytes, counts, entries and rows are identical.
4. **Criterion 7's 2358.70 s** is an old reference. Nothing here depends on it.

## Gaps
- **G1 LOW, review finding 1, confirmed (H11).** If the two `id()` copies drift, the `not.toContain(id(...))` checks at instruments-heap lines 372 and 439 test nothing and stay green. At base one function fed both, so this is a small loss from this ticket. The exact `toEqual` on the refusal beside them still fixes its code, data and errors. Agree: fix in CAP-156.
- **G2 LOW, review finding 2, smaller than it reads (H12).** A changed builder `N` fails the byte pin. Only a changed parent `N` goes unnoticed, and it only misstates the logged row count. Agree: fix in CAP-155.
- **G3 LOW, older than this ticket (H9, H10).** A counter that reads double in the fixture code gives a smaller fixture with every test green, so the memory proof would run below the limit. Same at base. The `fixture:` and `rows` lines in the gate log show it; nothing compares them automatically.
- **G4 INFO (H8).** Positions-diff no longer recounts the final text separately, so an undercount is caught later, by the child's exit code. Still red.
- **G5 INFO.** The saved logs do not print the Node version. 26.14.0 is the engineer's statement; 26.15.1 was installed on this host at 21:33Z today, after his runs.

## Open, not QE's
- Criterion 7: the gate-form full run, the 80% lines threshold (the worker no longer runs `prices/file.ts` and `unknowns.ts` in these files) and hosted CI.
- **The host's default `node` is now 26.15.1.** My runs used 26.14.0 by path. Check the Node version before the batch T2 and record it.
- No Security/NFR trigger: test-only, NFR-15 limits unchanged. Proposed move: In Review -> Ready for UAT. QE has not moved the board.

## State
Suite lock held three times (21:44:59Z-21:45:47Z, 21:45:57Z-22:20:01Z, and the PM4/PM5 series to 22:40:54Z), each taken on the first `mkdir` and released. After every probe: `git checkout HEAD -- test/cli src` and an empty `git status`. `dist` rebuilt at the end and identical to /tmp/capdesk-cap152's. The engineer's two worktrees are untouched. Script, diffs, logs and JSON: /tmp/claude-1000/s/115087747462/scratchpad/cap152-qe/ (`run.py`, `summary.txt`, `out/`).
