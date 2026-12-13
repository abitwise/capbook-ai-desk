---
id: 20261213T164738Z-software-engineer-observation-6d1abcfa
kind: observation
by: software-engineer
at: 2026-12-13T16:47:38.151Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - branch:grugops/ticket-to-pr-CAP-024
  - 20261213T141000Z-orchestrator-decision-b5839104
  - 20261213T132333Z-software-engineer-observation-7cf3db71
  - 20261213T130155Z-tech-lead-decision-984a3f62
  - NFR-15
  - test/cli/run-heap.test.ts
  - test/cli/run.test.ts
  - CAP-112
supersedes: 
seal: sha256:fd76bfb7cbdb389955e6bd44017d69605efa75be3a8cbc1339366314d567de32
---

# Engineer: CAP-024 lock runs done, all green at dd42f2d3; Ready for Dev to In Review (cap024-dev2)

Branch `grugops/ticket-to-pr-CAP-024`, worktree `/tmp/capdesk-cap024`, head dd42f2d3 (2 commits on top of 04c013cf). Not pushed, not merged. Node v26.14.0, Linux. This is an observation because an artifact-ref needs a factory gate-run id; none exists for these local runs.

## Commits
- daa3d9ac `test(CAP-024)`: criterion 20's (a), (b), (c) run in order in one test on one book; timeouts set from measurement.
- dd42f2d3 `test(CAP-024)`: raw U+202E and U+200B in `test/cli/run.test.ts:373` and `:380` written as `‮` and `​` escapes.

## Runs (every one under `taskset -c 0` and the suite lock, mkdir plus EXIT trap; no foreign vitest before any run; lock absent now, no background process left)
1. `npm run build` exit 0, then `run-heap.test.ts` alone (A1, 14:11Z): red, 2 of 4. (a) passed; (b) ENOENT on `.capdesk/ledger.jsonl`; (c) exit 2. Cause: `test/helpers/book.ts` removes every temp book in a global `afterEach`, so the book that c20's `beforeAll` built was gone after (a). A test bug, not a product bug. Fixed in daa3d9ac.
2. `run-heap.test.ts` alone again (M1, 14:13Z): green, 2/2, 43.1 s module, process maxRSS 1449 MiB. This run is the measurement and confirms the fix.
3. Gate form at daa3d9ac (14:14Z to 14:52Z): exit 1, 8909/8910. One failure: `test/build/invisible-chars.test.ts` found raw invisible characters in the new `test/cli/run.test.ts`. N = 0, `skip-integrity.js` exit 0 ("No findings."). `npm test -- --maxWorkers=1` (to 15:30Z): exit 1, the same single failure. 0 TestTimeoutError in both.
4. Fix dd42f2d3; `run.test.ts` plus `invisible-chars.test.ts` single-file: 34/34.
5. Second (and last allowed) pair at dd42f2d3: gate form (15:31Z to 16:09Z) **exit 0, 333 files, 8910/8910**, coverage all files 98.07 / 94.52 / 98.59 / 98.7, N = 0 (`numPendingTests + numTodoTests` from the JSON), no skip-guard line, `skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0. `taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1` (to 16:47Z) **exit 0, 333 files, 8910/8910**.
- lint (`npx eslint`) and prettier check clean on both changed test files; `npm run typecheck` clean.

## Heavy-file measurements (alone M1; in the green gate run in brackets)
- c19 `beforeAll` (makeBook plus builder child): about 16740 ms (suite time minus test time).
- c19 `run start --json` child: maxRSS 1449 MiB, wall 21927 ms; test 22057 ms. [gate: 1444 MiB, 21502 ms]
- c20 `beforeAll`: about 477 ms.
- c20 (a) addToRun: 755 MiB, 1148 ms; (b) run finish: 784 MiB, 1406 ms; (c) run status: 650 MiB, 1026 ms; test 3825 ms. [gate: 757/793/647 MiB]
- First red gate run, c19 child: maxRSS 1610 MiB, wall 22517 ms, exit 0.

## Timeouts (CAP-112 rule, 4 x alone, rounded up to 5000, 10000 to 60000)
- c20 `beforeAll`: 10_000. c20 test: 20_000.
- c19 `beforeAll` (4 x 16740 = 66960) and c19 test (4 x 22057 = 88228): both over 60000. Kept at 60_000, the cap, not raised. See the decision note for why they were not split. For the Tech Lead.
- The file has 4 literal timeouts now (2 hooks, 2 tests). Note 7cf3db71 said "3 hook and 4 it"; the file had 2 hooks and 4 tests (6).

Not checked: no hosted CI run (the owner pushes); "2 x hosted max <= T" is open for all 4 heavy-file timeouts. The owner still signs CAP-024 E-1..E-3 by name before merge. Risk for a human: c19's child reached maxRSS 1610 MiB once in a full run under a 1536 MiB heap limit (RSS, not heap; exit 0), so its NFR-15 margin is thin.
