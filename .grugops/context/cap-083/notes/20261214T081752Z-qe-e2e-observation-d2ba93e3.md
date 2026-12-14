---
id: 20261214T081752Z-qe-e2e-observation-d2ba93e3
kind: observation
by: qe-e2e
at: 2026-12-14T08:17:52.002Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-qe
  - 1dec65f7
  - CAP-060
  - c74fb176
  - 732fa4cf
supersedes: 
seal: sha256:e6d43d0bbe6e07cab7e798141d5a7b860195a87e88a2a678d571fd1255ebee1c
---

# QE/E2E: CAP-083 commands run and results at 78e02bd8 + b63492f0

Everything ran in /tmp/capdesk-cap083-qe on Node v26.14.0, with node_modules symlinked from /tmp/capdesk-cap083. Every vitest run was single-file under `taskset -c 0` with `--coverage.enabled=false`. **No full run and no heavy-file run was made, and the suite lock was not taken** (overnight chain, then batch 47). `test/cli/positions-diff-heap.test.ts` (HEAVY_TEST_FILES) was not run; the gate 1dec65f7 covers it.

## Runs at b63492f0 (the candidate plus the QE file)
- test/cli/cap083-qe.test.ts: 15/15 (also 15/15 again after prettier --write)
- Criterion 4 and the plan's T4 set, all unedited since main: cap083-diff-count 3/3, positions-diff 35/35, cap062-qe 22/22, cap082-qe 28/28 (this includes "<V1 id16> <V2 id16>, %i good listings then %s", all 9 cases), cap082-unlisted 33/33, versions 34/34, cap067-version-cap 9/9, cap067-version-cap-qe 21/21. Total 185/185, the same as the engineer's count.
- Static guards that scan test/: no-skip 61/61, invisible-chars 8/8.
- `eslint test/cli/cap083-qe.test.ts` exit 0; `prettier --check` exit 0 after `--write`; `npm run typecheck` exit 0.

## Red at base f71365a0 (throwaway worktree, removed)
cap083-qe.test.ts: 14 failed, 1 passed (the boundary guard). Details are on the artifact note.

## Test integrity (criterion 4)
- `git diff --stat main...78e02bd8 -- test/`: only `test/cli/cap083-diff-count.test.ts` (new). No merged test was edited by the candidate or by QE.
- The candidate contains main f77493e4 (merge-base f71365a0 descends from it).

## Merge checks (git merge-tree --write-tree, candidate 78e02bd8)
- With `grugops/ticket-to-pr-CAP-060` d6952244: clean, rc 0, tree c9ce616a. This matches the engineer's c74fb176, so **the earlier finding is confirmed**.
- With main: clean (dfe8ad7f).
- With the other in-flight branches, all clean (rc 0): CAP-023 baa7e488, CAP-086 58c767fe, CAP-112 11c566aa, CAP-128 3f113aeb, CAP-133 1c0c6359, CAP-136 5b168f35, CAP-145 3edf5351.

## Not run (UNKNOWN - verify)
- `npm test` and the skip-registry check at b63492f0. The QE file adds 1 file and 15 tests, so a gate at b63492f0 should give 342 files and 9102 tests with N=0. Those numbers are not measured. At 78e02bd8 the gate 1dec65f7 gave 9087/9087 with N=0.
- Per-line coverage of the new lines was not measured in isolation. The gate's overall figures at 78e02bd8 were 98.1/94.55/99.04/98.77, and the QE table and CLI cases take both branches of every `isCountProblem` condition.

## Flaky risk
Low. The tests use about 400 small temp files per case and no timers. The seam is deterministic: listings are counted per path, and the count of 4 is asserted.
