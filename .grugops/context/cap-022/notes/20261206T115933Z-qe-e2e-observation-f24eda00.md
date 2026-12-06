---
id: 20261206T115933Z-qe-e2e-observation-f24eda00
kind: observation
by: qe-e2e
at: 2026-12-06T11:59:33.287Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - NFR-01
  - NFR-15
  - 20261206T112133Z-software-engineer-claim-5afa0384
supersedes: 
seal: sha256:2aa10c39691363bd639f2915cbd7c47358fb2a97f30805d087492362ffcdbcf6
---

QE/E2E, subtask cap-022-qe, 2026-12-06. Gate run on CAP-022 candidate 641a23b (branch grugops/ticket-to-pr-CAP-022, base local main 43bc461), in my own detached worktree /tmp/capdesk-cap022-qe (removed after). Linux, Node v26.12.1, npm 11.20.0. Commands are the AGENTS.md slots, run in this order, dist and coverage removed before build.
- npm ci: exit 0.
- npm run lint: exit 0, no warnings printed (quality.lint strict false; autofix not needed).
- npm run typecheck: exit 0.
- npm run build: exit 0. node scripts/check-licences.mjs: exit 0.
- Gate test run, CAP-099 form (timeout -s KILL 1500 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json): exit 0. 309 files; 8617 tests, 8617 passed, 0 failed, 0 pending, 0 todo; 1280 suites; 989 s. No guard line.
- Skip count N = numPendingTests + numTodoTests = 0 (read from the JSON, not assumed).
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- npm test alone: exit 0, 309 files, 8617 passed.
- Coverage (lean mode, threshold not enforced beyond vitest's lines 80): all files 98.2 / 94.79 / 98.86 / 98.73 (stmts/branch/funcs/lines). src/core/compute/figures.ts 100/95.87/100/100; src/core/compute/command.ts 94.11/83.87/100/100 (uncovered 29-42, 53, 77: refusal branches of loadPolicy/loadPositions and readHeads); src/core/prices/file.ts 100/95/100/100.
- Criterion 18 heavy child in this run: exit 0, maxRSS 1525 MiB, wall 31129 ms, stdout 37981036 bytes.
- The engineer's claim 5afa0384 (8617/8617, N 0, registry clean) is reproduced.
Not run: the UAT spec-integrity step (no *.uat.spec.ts in the tree, so not applicable); scripts/check-uat-oracles.js (absent on this host: UNKNOWN - verify, non-blocking); the E2E slot is UNKNOWN - verify in AGENTS.md (CLI goldens run inside the unit suite); trace-render (it writes files and I was told not to edit or commit; state-check reports CAP-022's trace file stale, see below). Still UNKNOWN - verify: macOS CI and the 24-run matrix there (SA-Q80 proof), Node 24.11.
state-check (node tools/grugops/state-check.js ., main checkout, read-only): exit 1, 4 trace-stale findings (traceability CAP-017, CAP-022, CAP-123, FR-02). Non-blocking; a trace render is due by the Orchestrator.
