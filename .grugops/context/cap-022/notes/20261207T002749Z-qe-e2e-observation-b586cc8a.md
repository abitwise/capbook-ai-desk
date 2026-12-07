---
id: 20261207T002749Z-qe-e2e-observation-b586cc8a
kind: observation
by: qe-e2e
at: 2026-12-07T00:27:49.085Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T235547Z-software-engineer-claim-d1826085
  - 20261206T235621Z-orchestrator-decision-b8318763
  - NFR-15
supersedes: 
seal: sha256:6af72593b23fed0a4c4597a180d71c1fe771d2975ae416d305158da1781fbe1e
---

QE/E2E, subtask cap-022-qe3, 2026-12-07 (UTC). Gate run on CAP-022 candidate 5636c17e (grugops/ticket-to-pr-CAP-022), in my own detached worktree /tmp/capdesk-cap022-qe3 (removed after). Linux, Node v26.12.1, npm 11.20.0. AGENTS.md commands in CI order; dist and coverage removed before the build. No other gate ran on this machine.
- npm ci: exit 0.
- npm run lint: exit 0, no warnings.
- npm run typecheck: exit 0.
- npm run build: exit 0. node scripts/check-licences.mjs: exit 0 ("check-licences: ok (package-lock.json)").
- Gate test run, CAP-099 form (timeout -s KILL 1500 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json, no filter): exit 0. 317 files, 1334 suites; 8770 tests, 8770 passed, 0 failed; 818 s wall. No skip-guard line.
- Skip count N = numPendingTests + numTodoTests = 0, read from the JSON.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- npm test alone: exit 0, 317 files, 8770 passed, 788 s.
- Coverage (both runs): 98.16 / 94.69 / 98.93 / 98.69 (stmts/branch/funcs/lines); src/core/prices 100 / 98.3 / 100 / 100; src/core/prices/file.ts 100 / 95 / 100 / 100 (uncovered branches 115, 187). Same totals as the engineer's.
- The criterion 33 test passed in 4642 ms under coverage (60 s kill bound). Criterion 18 heavy child: exit 0, maxRSS 1612 MiB, wall 24419 ms, stdout 37981036 bytes (RSS is not the heap; see ec801afb).
- The engineer's claim d1826085 (8770/8770, N 0, registry clean, npm test alone green) is reproduced.
Host check (Workflow 05 step 3, node tools/grugops/host-protection.js): main is unprotected (no ruleset pull_request rule, no classic protection), production environment not checked by design, as in 0781c70a and 7170c67d. state-check (planning checkout, read-only): "No findings", trace fresh.
Not run: UAT spec-integrity (no *.uat.spec.ts); scripts/check-uat-oracles.js (absent: UNKNOWN - verify, non-blocking); npm audit (needs the network: UNKNOWN - verify); the E2E slot is UNKNOWN - verify in AGENTS.md (CLI goldens run in the unit suite). Still UNKNOWN - verify: macOS, Node 24.11 and the 24-run matrix in CI (SA-Q80).
