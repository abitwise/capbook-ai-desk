---
id: 20261216T171417Z-software-engineer-decision-fb81f34d
kind: decision
by: software-engineer
at: 2026-12-16T17:14:17.763Z
verified_by: 
confidence: high
refs:
  - CAP-159
  - f0498cab
supersedes: 
seal: sha256:4baa115cf62bcad2cf1917ff43c67de2f5df60a7f9401785aa4c834ec5d2dee6
---

Review: pass
Commit: f0498cab6d8c3a963f4158076778d883b227e6d8

Agent code review of CAP-159 (cap159-review) by a context that did not write the code. Diff main...grugops/ticket-to-pr-CAP-159, merge base 36f75b94.

## Changes asked for
None.

## What I checked
- **Fail-closed.** In scripts/survey-timeouts.mjs `parseLog`, a timed line becomes a row only as a placeable single-line case or as the tail of a pending head with a placeable depth. Every other timed non-file line reaches `unplaced.push`. `durationLines`, the count check and `parseStep` are unchanged.
- **Clearing the pending head.** It is cleared on a file line (timed or not), an untimed suite line, a case line (placed or not), and every other timed line, whether or not it matches as a tail. A new head replaces it. Probes: two tails give one row and one unplaced line; `x5ms` after a head clears it; a head before any file line gives no row.
- **Differential run, base script against candidate, 300,000 random line mixes** (2,037 of them produced multi-line rows). 0 violations of: base rows kept, byte-identical and in order; same files and durationLines; each added row removes exactly one unplaced line; no new unplaced line; each added row has a line break in its title; with no untimed file line present, no exit 0 with an unplaced line.
- **8 real hosted logs already in scratch.** The 4 of criterion 4: base 4, 4, 4, 2 unplaced, candidate 0; counts 2431, 1166, 2674, 1158, as the engineer recorded. Plus 4 newer ones (2 in the scratchpad root, 2 under ci161): base 4 unplaced each, candidate 0. On all 8 the base rows are kept in order and every added row is in test/cli/cap086-qe.test.ts.
- **Tests.** survey-parse 18, survey-join 13, survey-timeouts-qe 15 passed, 0 skipped, each file alone. The expected titles are spelled out in the cases. Prettier passes on both changed code files.
- **Test integrity.** 3 changed paths, all allowed. 0 removed lines in test/scripts; existing fixtures and the other two survey test files are not in the diff. No skip-registry row changed. main has not touched these files since the merge base, and a trial merge has no conflict.
- **Safety.** No eval, child process, network, secret or new dependency in the script. The new tests write synthetic text to a temp directory.

## LOW remarks (none blocks)
- L1, already in the base, not caused by this diff: an untimed file line counts in `files` but not in `durationLines`, so it can cancel one unplaced line. ` ✓  light  a.test.ts (2 tests)` followed by an unplaceable `     ✓ deep 300ms` prints `0 case rows + 1 file lines = 1` and exits 0, in base and candidate alike. A possible follow-up is to make the check also require `unplaced.length === 0`. Not seen on the 8 logs (candidate unplaced is 0 on each).
- L2: if a middle line of a title itself looks like a head (indent of 3 or more, then a glyph), the row keeps only the title from that line on, and the check passes. If it looks like a suite line, the tail is unplaced and the check fails. No such title is on the 8 logs.
- L3: vitest 5.1.2 prints ` (retry xN)` or ` (repeat xN)` after the duration, so such a case line is untimed and now opens a head (a form of the accepted R-159-6). vitest.config.ts sets no retry. I did not search the tests for a per-test retry.
- L4 (lean, merge): survey-parse.test.ts imports `node:fs` twice, which keeps the diff to added lines only, and `asTempLog` leaves its small temp directories behind.

## Not covered
- The T2 gate and coverage (settled at this commit, not rerun), lint, typecheck and build (the engineer's record), and QE (separate).
- The join on the added rows was not rerun on real logs; the engineer's record stands. No log was fetched, and no Windows log was read.
- R-159-2 to R-159-7 were not reopened.
