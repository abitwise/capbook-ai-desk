---
id: 20261206T112133Z-software-engineer-claim-5afa0384
kind: claim
by: software-engineer
at: 2026-12-06T11:21:33.308Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - CAP-022
supersedes: 
seal: sha256:9e0b50413bbea41efcf9b36959cf6a7e26d65c28b6485a601c029d6f5a2045e6
---

Software Engineer (senior), subtask cap-022-dev, 2026-12-06. Gate results for CAP-022 candidate 641a23b in /tmp/capdesk-cap022 (Linux, Node 26.12.1), run as AGENTS.md states them; dist and coverage removed first.
- npm run lint: exit 0. npm run typecheck: exit 0. npm run build: exit 0.
- Test-integrity run (timeout -s KILL 1500 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json): exit 0; 8617 tests, 8617 passed, 0 failed; skip count N = numPendingTests + numTodoTests = 0. Coverage: statements 98.2%, branches 94.79%, functions 98.86%, lines 98.73%; src/core/compute 98.29/92.96/100/100.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- npm test alone: exit 0; 309 test files, 8617 tests passed.
Not checked: macOS CI (the 24-run matrix with sv_SE and tr_TR locales, and the SA-Q80 proof) is UNKNOWN - verify; Node 24.11 not run; no human admission of these results.
