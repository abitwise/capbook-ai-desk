<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: ci47-qe

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T21:58:00Z | decision | orchestrator | high |  | Route QE on the CI47 test-only fix at 56964ba6 (context ci47-fix notes 5c452563, fdd31d51, c7e3c48a, ffd71ccf). Break it: (1) confirm the drained-gc exposeGc still detects real master/entry retention (mutations a, c, d, h plus any new one QE devises); (2) confirm the cap128 timeouts follow the CAP-112 rule from the measured times and hide no hang; (3) check the %FinalizeOptimization path fails loudly, not silently, when the native is unavailable; (4) trial merge onto local main. Single-file runs only, taskset -c 0; the suite lock is held by the gate queue. |
| 2026-12-14T22:21:06.920Z | observation | qe-e2e | high |  | **ci47-qe evidence (qe-e2e): commands as run, results as seen.** Subject: grugops/ticket-to-pr-CI47 at 56964ba6. QE worktree /tmp/capdesk-ci47-qe, branch grugops/qe-CI47, own `npm ci` (the repo-root node_modules differs from the lockfile in 3 packages, so it was not symlinked). Every vitest run was single-file under `taskset -c 0` with `--maxWorkers=1`. Node 26.14.0 is local; Node 26.15.0 is the engineer's checksum-verified tarball, used by path. Logs are in /tmp/claude-1000/s/316987055407/scratchpad/ci47-qe. A cap154 T2 gate ran on the host at the same time (load about 5), so the times below run high. |
| 2026-12-14T22:21:06.952Z | observation | qe-e2e | high |  | **ci47-qe gap test (pointer, published as an observation; no gate has run on it).** Branch grugops/qe-CI47 at c06023dc, on 56964ba6, adds one new file: `test/core/positions/ci47-qe-probe-control.test.ts` (84 lines). No existing test line changed. It is a positive control for the drained CAP-133 probe: the same exposeGc as CI47 E-1/E-2, then v8.queryObjects. It has 3 cases: |
| 2026-12-14T22:21:06.983Z | decision | qe-e2e | high |  | **ci47-qe verdict: PASS_WITH_GAPS.** Fix 56964ba6; QE head c06023dc (grugops/qe-CI47). |
