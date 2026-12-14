---
id: 20261214T003509Z-software-engineer-observation-4b487599
kind: observation
by: software-engineer
at: 2026-12-14T00:35:09.957Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - cap145-dev
  - NFR-10
  - NFR-14
  - NFR-15
  - de47744d
  - 3edf5351
supersedes: 
seal: sha256:ae7fedc3b3c8ea2bf3eeb7a835cefdb8292f737617841d1715cbc2d4fe032f0e
---

# CAP-145 dev runs at candidate 3edf5351 (cap145-dev)

All under `taskset -c 0`, Node v26.14.0, worktree `/tmp/capdesk-cap145`.

- Red at base: the 3 new files copied into a throwaway `git worktree add --detach` at main 8d00af88 (removed after): 12 of 13 fail (readOpenRun absent; addToRun writes both bad entries; NOT_A_BOOK / exit 0 for the harness). The 1 pass is the well-formed `--harness` control.
- Green at candidate: the 3 new files plus `test/core/codes.test.ts`: 4 files, 31 tests pass.
- T6 light regression: `test/core/run/` (all 7 files), `test/cli/run.test.ts`, `run-cap`, `run-faults`, `run-seams`, `cap024-qe`, `test/core/codes.test.ts`, `contract-qe`, `book`, `stderr-lines`, `main`, `cap097-docs`, `cap116-docs`, `cap129-command-listings`: 20 files, 326 tests pass.
- `npm run typecheck` exit 0; eslint on the changed and new files exit 0; prettier applied to changed source and test files. `npx prettier --check docs/commands.md` already warns at the base; not touched beyond the new row (padded to the table's widths).
- **Lock runs: 0 of 3 done, lock-blocked.** `capdesk-suite.lock` is held by `cap023-dev2 two full runs at baa7e488, pid 1093536, 2026-12-14T00:00:50Z` (its gate-form vitest was running). Nothing waited and nothing removed it. Still to run at 3edf5351: (1) `test/cli/run-heap.test.ts` alone (c6, NFR-15: record maxRSS and wall time), (2) the gate form, (3) `npm test -- --maxWorkers=1`. Expected totals against the batch 46 base (340 files, 9084 tests, de47744d): 343 files, 9097 tests, N = 0 - UNKNOWN - verify until the runs pass.
