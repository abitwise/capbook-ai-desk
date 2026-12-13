---
id: 20261213T225859Z-software-engineer-observation-732fa4cf
kind: observation
by: software-engineer
at: 2026-12-13T22:58:59.410Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-dev
  - de47744d
  - ce8b5296
supersedes: 
seal: sha256:0a696aa24c5d54ab066344a8526c1c080db83058f3a444e0b8b668428b5453ef
---

# CAP-083 observation: tests, lock status, Not checked

## Status: LOCK-BLOCKED for the 2 candidate full runs
Candidate `78e02bd80562c4c6b4c4304d8c0d4dbacbeba89c`. The suite lock directory exists and its owner file reads `cap128-dev3 pid 544711 gate at 3f113aeb since 2026-12-13T22:29:50Z` (vitest 544729 running). No wait loop, nothing removed, no full run made. The gate form and `npm test -- --maxWorkers=1`, the skip-count capture and the registry check are NOT done: `UNKNOWN - verify`. Expected when they run: 341 files, 9087 tests (base 340/9084, N=0, batch 46 gate note de47744d, reuse confirmed by the Orchestrator), skipped and todo 0.

## What ran (no lock: no full run, no HEAVY_TEST_FILES file)
- `taskset -c 0 npx vitest run --coverage.enabled=false` on the 8 plan files: `test/cli/cap083-diff-count.test.ts`, `test/cli/positions-diff.test.ts`, `test/cli/cap062-qe.test.ts`, `test/core/book/cap082-qe.test.ts`, `test/core/book/cap082-unlisted.test.ts`, `test/core/book/versions.test.ts`, `test/core/book/cap067-version-cap.test.ts`, `test/core/book/cap067-version-cap-qe.test.ts`: 8 files, 185 tests, all pass; the 7 existing files are unedited (criterion 4). `positions-diff-heap.test.ts` not run (heavy; the gate covers it).
- `npm run lint`, `npm run typecheck`, `npm run build` exit 0. Prettier clean on the 3 files.
- The first single-file run failed in `build-dist` because of a typecheck error in my own first draft (`isCountProblem` typed `VersionProblem`; test indexing under `noUncheckedIndexedAccess`). Both fixed before the commit.

## Not checked
- Criterion 4's "`npm test` exits 0" and the skip registry check (need the lock).
- The race (listing failure on `<b>` after `<a>` stopped) has no test, as the plan decided; it holds by construction (the count problem never enters `reported`). QE may probe it with the cap082-qe listing seam.
- Coverage of the new lines is not measured on its own; the new tests exercise both branches of `isCountProblem` in the diff path (the listing problem is covered by the existing cap082 tests).
