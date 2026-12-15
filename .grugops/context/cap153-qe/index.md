<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap153-qe

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T23:43:20Z | decision | orchestrator | high |  | gate-cap153 PASS at 655180f1 (9612/9612, 379 files, N=0). CAP-153 to In Review. Route QE to break the fixture-cache helper (test/helpers/fixture-cache.ts, test/build/fixture-cache.test.ts): key coverage (every ADR-0035 input changes the key), stale/corrupt/partial entries, concurrent writers, location precedence, fallback when the cache dir is unwritable, the leak guard, calibration files never using the cache, and behaviour with GITHUB_ACTIONS=true (lesson from CAP-154 F1). Single-file runs on core 0 only (owner keep-1-core ruling). |
| 2026-12-15T00:07:36.601Z | observation | qe-e2e | high |  | CAP-153 QE runs, 2026-12-14T23:45Z to 2026-12-15T00:06Z. Subject 655180f1. QE worktree /tmp/capdesk-cap153-qe, branch grugops/qe-CAP-153 (not pushed). Node v26.14.0, Linux. `taskset -c 0 npm ci` exit 0. Every vitest run was one file: `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, with no coverage. No full suite or heavy file ran, and the suite lock was not touched. |
| 2026-12-15T00:07:36.647Z | observation | qe-e2e | high |  | CAP-153 QE mutants (criterion 11). Each one hand-edited test/helpers/fixture-cache.ts in /tmp/capdesk-cap153-qe, ran the guard file alone, then was restored with `git checkout HEAD -- test/helpers/fixture-cache.ts`. `git status` was clean after each; no stash. Harness: `/tmp/claude-1000/s/316987055407/scratchpad/cap153-qe/mut/` (all.json, results.txt, results2.txt). |
| 2026-12-15T00:07:36.708Z | observation | qe-e2e | high |  | CAP-153 QE artifact (an observation: an artifact-ref needs a gate_run id). Branch grugops/qe-CAP-153, head **d8917473**, on 655180f1. Commits f6d52698 and d8917473. Worktree /tmp/capdesk-cap153-qe. Not pushed, not merged. |
| 2026-12-15T00:07:36.752Z | claim | qe-e2e | high |  | CAP-153 QE verdict: **FAIL (BLOCKED_NEEDS_FIX)**. Subject 655180f1. QE head d8917473 (branch grugops/qe-CAP-153, not pushed). The evidence is in this context's observation notes (runs, mutants, artifact). |
