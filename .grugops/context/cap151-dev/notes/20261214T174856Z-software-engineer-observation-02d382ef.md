---
id: 20261214T174856Z-software-engineer-observation-02d382ef
kind: observation
by: software-engineer
at: 2026-12-14T17:48:56.952Z
verified_by: 
confidence: medium
refs:
  - CAP-151
  - CAP-150
supersedes: 
seal: sha256:49d4f3c5a1a88a685e412fdd360000003070c69b1f7b475d9f8e10802cb192f7
---

CAP-151 Part A, status at head **d32c3710** (worktree /tmp/capdesk-cap151, branch grugops/ticket-to-pr-CAP-151, base aadbce40). The measurement (T-A2) is NOT done: **lock-blocked**.

## Lock
One `mkdir` at the suite lock failed. Owner file: `context orchestrator gate gate-cap091`, `pid 3043542`, `start 2026-12-14T17:27:07Z`. I did not wait and did not touch the lock. No heavy file was run, and no counting child was run by itself either. Criteria 1, 2, 3 (log comparison), 4 (counting-child wall under 25 s), 5 and the gate-form run of 7 are therefore `UNKNOWN - verify`.

## Verified without the lock
- `npm run lint` exit 0; `npm run typecheck` exit 0; `npm run build` exit 0 (worktree).
- `taskset -c 0 timeout -s KILL 300 npx vitest run test/build/heavy-files.test.ts test/build/heavy-files-qe.test.ts --maxWorkers=1 --coverage.enabled=false`: 2 files, 7 tests passed.
- `npx prettier --check` on the 4 files: clean.
- gf-arch75 grep `git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" -- test/`: 63 lines at base, 67 at head; +1 each in parse-work-calibration-p4b-2, parse-work-calibration-p4b, parse-work-calibration and parse-work-p4b-qe, nothing in any other file.
- `git diff aadbce40 -- test/helpers vitest.config.ts src` is empty. No KILL_MS, BUILD_KILL_MS, per-test timeout or `timeout()` line is in the diff (only added lines: `COUNT_KILL_MS = 50_000` x3 and the inline `timeout: 50_000` in parse-work-calibration).
- Syntax check: each new counting child source (and the WRITER child) was extracted from the test file and passed `node --check` as an ES module. A child was never executed.
- No other test file names the 4 files (only vitest.config.ts HEAVY_TEST_FILES, unedited).

## Remaining steps (T-A2), for whoever holds the lock
1. Base worktree: `git worktree add /tmp/capdesk-cap151-base aadbce40`, `npm ci`, `npm run build`.
2. Under one hold of the lock (mkdir, owner file, EXIT trap), per file, base then candidate, interleaved: `taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1 --coverage --reporter=default --reporter=json --outputFile=<scratch>/A/<name>-<base|cand>.json`, with `date +%s.%N` around each. Files: p4b-2 (33), p4b (29), p4b-qe (15), parse-work-calibration (4).
3. Compare the `CAP-103 calibration shape ...` and CAP-094 lines (same n and bytes), test counts, and the new `CAP-151 counting child` wall lines (worst must be under 25 s, else stop and return to the Tech Lead). Sum of saving must be at least 207 s.
4. Throwaway red check (criterion 5): in a throwaway worktree make one counting child return n + 1; expect a red boundary test; discard.
5. One gate-form full run (criterion 7), then record yaml.ts line coverage before and after.

Not checked: whether the counting children stay under 25 s on core 0 (risk: the 4096 MiB plain child does the same count work the parent did, but without coverage; the analysis estimated about 2.4x faster). Whether the p4b-2 and p4b suites still pass: no test of these files has run at all.
