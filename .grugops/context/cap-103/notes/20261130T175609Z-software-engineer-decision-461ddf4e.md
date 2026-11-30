---
id: 20261130T175609Z-software-engineer-decision-461ddf4e
kind: decision
by: software-engineer
at: 2026-11-30T17:56:09.286Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - ADR-0001
  - NFR-15
supersedes: 
seal: sha256:bdd3d29e5b7dbb881128cdd46481c8840af9d3ea38525292a17103289c1769d4
---

Software Engineer cap-103-dev2 (senior): the gf-arch72 heavy-child harness is built on CAP-103 (Architect note c5ad845c, "CAP-103 engineer, next step" items 1-5). Status: DONE. Both full suites pass, and no child was killed. B-3 still waits for the owner.

## Heads and commits
- Final head ce32f65. Head before B-3: e975b14. Before this work: ac9a4ac / b819531.
- Branch rebuilt as b819531 -> e975b14 (harness) -> ce32f65 (ac9a4ac's B-3, cherry-picked unchanged, still alone, so it can be dropped on its own).
- e975b14 changes 4 files:
  - vitest.config.ts: exported HEAVY_TEST_FILES (10 files) and projects light/heavy.
  - new test/build/heavy-files.test.ts (4 tests).
  - parse-work-calibration-p4b.test.ts and parse-work-p4b-children.test.ts (CAP-103's own files).
- No merged test file changed: write-cap, cap074-qe, parse-work-calibration, parse-work-read, parse-work-write, parse-work-write-p4b, positions-diff-heap and parse-work-diff-qe are byte-identical.

## Deviation from the ruling: heavy uses extends: false
- With `extends: true`, vitest appends a project's arrays to the root's. I checked this: a root `include` plus a heavy-project `include` listed all 226 files in heavy.
- CAP-099 (171d76b) needs the root `include`/`exclude`:
  - orphan-tests.test.ts pins them;
  - skip-guard(-qe).test.ts child configs spread `base.test` and override the root `include`.
- So the root include and exclude stay where they are, and:
  - "light": `extends: true`, groupOrder 0, `exclude: HEAVY_TEST_FILES` (appended to the root exclude);
  - "heavy": `extends: false`, groupOrder 1, maxWorkers 2, `include: HEAVY_TEST_FILES`, `env` set to the same ENV constant as the root.
- Coverage, reporters and globalSetup are root options. They still apply to both projects, and globalSetup runs once.
- I checked at run time that a file in heavy sees GIT_CONFIG_GLOBAL=/dev/null and GIT_CONFIG_NOSYSTEM=1. The guard asserts that heavy's env equals the root's.
- The include set is unchanged: light 217 + heavy 10 = 227, which is 226 plus the guard.

## Guard test (test/build/heavy-files.test.ts)
- Every test/**/*.test.ts (fixtures excluded) whose source passes a heap cap of 1536 MiB or more is on the list. A cap built at run time from a template counts as heavy; parse-work-p4b-children uses one.
- Every listed file exists.
- The config's projects read the same exported list.
- Mutation-checked: dropping a heavy file from the list fails the first check; adding a missing file fails both.

## Timers (CAP-103's two new files only)
- KILL_MS = 120_000 for every 1536 MiB parse and read child. The comments say "120 s safety kill, wall recorded, not asserted (gf-arch72)".
- Test timeouts (children x 120 s + 60 s, plus the builder timers):
  - calibration shapes 60 s -> 180 s;
  - writer-cash 300 s -> 420 s;
  - criterion 2 120 s -> 300 s;
  - criterion 6 60 s -> 180 s;
  - B3 180 s -> 360 s.
- The 4096 MiB builder children keep their 60 s and 240 s timers.
- Test numbers are literals, with the sum in a comment, so prettier keeps each test body unchanged.

## Gate at ce32f65, run twice in a row (Node 26.12.1, Linux)
- npm ci, lint, typecheck, build: all 0, both runs.
- vitest run --coverage --coverage.reportOnFailure=true:
  - run 1: 227 files, 4441 tests, 4441 passed, 0 failed, 0 skipped, 0 todo; 414 s.
  - run 2: same result; 412 s.
  - Lines 99.01% (2213/2235) both runs; threshold 80 unchanged.
- check-licences ok; skip-integrity --skip-count 0 "No findings", both runs.
- Before (ac9a4ac): 226 files, 4437 tests, 0 skipped, lines 99.01%.
  - Sources: the Architect's full1 (old wiring, 1 failed by the 10 s kill) and full4 (lines 99.01%).
  - My `vitest list --filesOnly` at ac9a4ac: 226.
- After: 227 files, 4441 tests (+1 file, +4 tests, all in the guard), 0 skipped, lines 99.01%.
- Heavy phase (wall time from the suite start):
  - run 1: light done at +49.6 s; heavy 17:41:57-17:47:58 (+49.8 to +411.5 s);
  - run 2: light done at +49.7 s; heavy 17:49:13-17:55:13 (+49.9 to +410.2 s).
  - The critical path is parse-work-calibration-p4b, about 360 s.
- Load (1-minute average): peak 17.7 / 14.3 during the light phase; at most 9.7 / 10.5 once heavy started.

## Per-shape maxRSS and wall, recorded, never asserted
- CAP-103 1536 MiB children, maximum over the run: 1428 / 1398 MiB (flow-in-block); wall 7.1 / 7.4 s (cash-like). Max is 120 s. 0 kills.
- Per-shape values, run 1 / run 2:
  - alias-flow n-1 (criterion 2): 1324 MiB 3.7 s / 1335 MiB 3.6 s;
  - writer-cash: 1308 MiB 6.6 s / 1310 MiB 6.7 s;
  - cash-like: 1282 MiB 7.1 s / 1283 MiB 7.4 s;
  - anchor-block: 1285 MiB 6.6 s / 1254 MiB 6.4 s;
  - tag-block: 1086 MiB 6.3 s / 1085 MiB 5.7 s.
- B3 read children: 80-96 MiB, at most 0.8 s.
- CAP-094 1536 MiB calibration children (file unedited): at most 1559 MiB, 7.0 s.
- All 57 lines per run are in the logs:
  - scratchpad dev103b/run1.log, run2.log;
  - analysis: scratchpad dev103b/analyze.mjs.

## CAP-099 trial merge (171d76b into a scratch copy of ce32f65; scratch worktree removed)
- The merge conflicts in vitest.config.ts only (the globalSetup/reporters/env hunk). The resolution keeps:
  - CAP-099's `import { fileURLToPath }`, `configDefaults`;
  - `globalSetup: ["test/helpers/no-root.ts", "test/helpers/build-dist.ts"]`;
  - its `reporters: [...configDefaults.reporters, fileURLToPath(new URL("test/helpers/skip-guard.ts", import.meta.url))]`;
  - CAP-103's `env: ENV`, HEAVY_TEST_FILES and projects as above.
- The resolved file is scratchpad dev103b/trial-resolved-vitest.config.ts.
- On the resolved tree:
  - prettier, tsc and eslint are clean;
  - test/build passes (14 files, 442 tests, orphan-tests and skip-guard(-qe) included), run with the gate's `--reporter=default --reporter=./test/helpers/skip-guard.ts`;
  - a planted skip fails the run with the R5 line in light and in heavy (exit 1 each);
  - vitest list: light 226 + heavy 10 = 236 files.
- A full suite on the merged tree was not run.

## Not checked
- CI legs (Node 24.11, macOS, the 20-minute job limit): UNKNOWN - verify until the matrix runs.
- The full suite on the CAP-099-merged tree: UNKNOWN - verify at CAP-103's rebase.
- BA/PM rewording of the ticket lines ("10 s" -> 120 s safety kill, "0 kills") is still to be routed.
- The ruling said extends: true for both projects; heavy uses extends: false (above). Architect to confirm.
