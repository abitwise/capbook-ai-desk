---
id: 20261201T155400Z-software-engineer-decision-afaf569d
kind: decision
by: software-engineer
at: 2026-12-01T15:54:00.795Z
verified_by: 
confidence: high
refs:
  - CAP-119
  - ADR-0001
supersedes: 
seal: sha256:601d0a40d377a56a776ac527a78b15eaa76ba0f85d59792801fb94fcd437543d
---

## CAP-119 engineer note (cap-119-dev, mid): the calibration file split, built and measured

Branch `grugops/ticket-to-pr-CAP-119`, base 2f28161, head 1c6a1e1 (one commit, `test(CAP-119): split parse-work-calibration-p4b into two heavy files (O-1, O-2)`). Not merged, not pushed. O-1 and O-2 were signed by the owner as one set (owner note 20261201T140925Z-orchestrator-decision-6e0e0669). The text built is exactly the ticket's O-2 after gf-plan87 (note cf509dfa).

### What was built (T1, T2; criteria 1 and 6)
- `vitest.config.ts`: +1 line, `  "test/core/model/parse-work-calibration-p4b-2.test.ts",`, between base lines 11 and 12 (both matched by text at the base). 13 entries now.
- Both files built by `plan87-mk.mjs` from `git show 2f28161:test/core/model/parse-work-calibration-p4b.test.ts`; the headers and the new file's `import { spawnSync }` line are the script's text, which is the ticket's text. No hand edit.
- Sizes: merged file `parse-work-calibration-p4b.test.ts` 12766 bytes, 317 lines; new file `parse-work-calibration-p4b-2.test.ts` 10947 bytes, 268 lines. Both match BA/PM's figures (12766 and 10947) and are inside the Tech Lead's 12730 and 10866 ±300. Heavy size order: p4b-qe 15158, p4b-children 12863, merged 12766, parse-work-write 11291, new 10947, positions-diff-heap 10532.
- Comparison (`dev119-cmp.mjs`, scratch): every O-2 range of base (1-2, 7-38, 40-132, 257-442 in the merged file; 1-2, 7-20, 24-33, 35, 38-45, 133-337, 377-396, 441-442 in the new file) appears byte for byte and in order: `f1 ranges ok`, `f2 ranges ok`. The SHAPES of the merged file then the new file equal base lines 46-256 (`plan87-mk.mjs`: true). Both files are unchanged by `prettier --check`; no reflow, no `eslint --fix` change.
- `git diff 2f28161 --stat`: 3 files (+273, -128). `git diff 2f28161 -- test` touches only the two calibration files (M and A). `git diff 2f28161 -- src .github package.json package-lock.json eslint.config.js test/build` is empty. `vitest.config.ts` adds O-1's line and removes none.

### Guards (criterion 4)
`test/build/heavy-files.test.ts` 4 tests and `test/build/heavy-files-qe.test.ts` 3 tests: 7 of 7 pass, unedited (`git diff -- test/build` empty); the helpers are copied, not shared.

### Tests (criteria 2 and 3)
- Base and head JSON (head1 vs base1), every test's full name and status: 8248 of 8248 equal, 0 failed, 0 pending, 0 todo; the 62 calibration titles match (29 + 33). N = 0 at every run. Test files 286 at base, 287 at head (+1).
- Each of the 62 children (61 shapes and the writer's cash builder) logged a `CAP-103 calibration` line in head1: max maxRSS 1452 MiB (`dash-nest-256`), max wall 7973 ms (`dash-key-staircase-16`); writer-cash 1307 MiB, 7265 ms. All 62 tests passed (the writer test asserts the 258835 rows), 0 heap aborts, 0 kills.

### Heavy phase, Linux, 2 workers, cache removed before every run (T4; criterion 5)
Full gate-form runs (the gate command below, kill bound 1500 s), each under the suite lock; `rm -rf node_modules/.vite/vitest` before each; node v26.12.1. Heavy phase = latest end minus earliest start over the heavy files (JSON startTime/endTime); sum = the files' durations. Load is the 1-minute average at start and end.

| run | order | whole run | heavy phase | heavy sum | ratio | calibration files | load start / end |
|---|---|---|---|---|---|---|---|
| base1 | 1 | 13:03 | 710.1 s | 1140.9 s | 0.622 | p4b 710.1 s (100 %) | 1.63 / 1.32 |
| head1 | 2 | 11:00 | 590.8 s | 1151.4 s | 0.513 | p4b 347.2 s (48.4 %, 29 tests), p4b-2 370.5 s (51.6 %, 33 tests) | 1.32 / 2.49 |
| base2 | 3 | 12:54 | 704.5 s | 1134.2 s | 0.621 | p4b 704.4 s (100 %) | 2.49 / 1.55 |
| head2 | 4 | 11:05 | 596.1 s | 1155.0 s | 0.516 | p4b 347.4 s (48.0 %), p4b-2 376.6 s (52.0 %) | 1.55 / 2.49 |

- Medians: base 707.3 s, head 593.5 s, a saving of 113.8 s (16 %). Every head ratio is at most 0.58 (0.513, 0.516; the TL model said 0.510 locally). Each calibration file's share is in the 40-60 % band (48.4 / 51.6 and 48.0 / 52.0).
- Start order, identical in both head runs, matching the Tech Lead's model (the lane-1 / lane-2 split is by who started when; offsets in s from the first heavy start):
  1. p4b-qe 0.0 (lane A, to 152 s);
  2. p4b-children 0.1 (lane B, to 26 s);
  3. calibration-p4b (merged) 26 (lane B, to 373 s);
  4. parse-work-write 173 (lane A, to 220 s);
  5. calibration-p4b-2 220 (lane A, to 591-596 s);
  6. then positions-diff-heap, cap074-qe, parse-work-read, write-cap, policy-heap, parse-work-write-p4b, parse-work-diff-qe, calibration on lane B, ending at 586-588 s.
  - Lane A: p4b-qe, parse-work-write, p4b-2. Lane B: p4b-children, p4b (merged), then the rest. Both calibration files sit on different lanes and overlap in time (220-373 s).
- Base order (both runs): p4b-qe and the calibration file started at once, the calibration file ran alone on one lane for 704-710 s while the other lane ran the other 11 heavy files to 458 s.
- The base ratio on this machine (0.621-0.622) equals QE's CI 0.61-0.64 and the earlier local 0.619 (int33).
- Order risk (R-119-1): the merged file (12766 bytes) did sort 3rd, after p4b-children (12863) and before parse-work-write (11291). Heavy-file edits can reorder this; the ratio stays the guard.

### Gate (criterion 7; T6)
Held under the shared suite lock for each full run. Kill bound used: `timeout -s KILL 1500` (AGENTS.md line 85, owner ruling), not the Tech Lead's stale 1200. Runs finished in 660-784 s of wall.
1. `npm ci`: ok. `npx eslint . --ignore-pattern '.claude/'`: exit 0. `npm run typecheck`: exit 0. `npm run build`: exit 0. `node scripts/check-licences.mjs`: exit 0 (`ok (package-lock.json)`).
2. Gate vitest run (head1; head2 identical): exit 0, 8248 of 8248 in 287 files, coverage 98.66 % lines, no skip-guard line.
3. N = numPendingTests + numTodoTests = 0 (head1, head2); `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: `No findings.`, exit 0.
4. `npm test` alone (15:40-15:51, load 2.49 at start): exit 0, 8248 of 8248 in 287 files.
No skip, todo, only, runIf, skipIf or retry added; no registry row.

### Not done / for others
- Criterion 8 (the CI run after the owner's push) and the merge order (CAP-118 first, then this ticket rebased on it) are the Orchestrator's and the owner's. The base worktree used for the base runs was removed afterwards.
- The scratch scripts and the JSON reports are in the session scratchpad with the prefix `dev119-` (`dev119-base1.json`, `-head1.json`, `-base2.json`, `-head2.json`, `dev119-drive.log`, `dev119-an.mjs`, `dev119-cmp.mjs`). None is committed.
