---
id: 20261213T230637Z-software-engineer-observation-95141dd3
kind: observation
by: software-engineer
at: 2026-12-13T23:06:37.799Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - cap136-dev
  - 8e8cb5b9
  - e6a29227
  - branch:grugops/ticket-to-pr-CAP-136
  - 5b168f3561af2f2f63e152ad8d162517309e6cbf
supersedes: 
seal: sha256:c4c75b8a1cdb63e783e7c9f8d52b22c462272a38025f18fc362c8b518d0e5142
---

Status lock-blocked for cap136-dev at candidate 5b168f35 (precedent: cap024-dev, cap023, cap060).

- Lock: one mkdir of /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock failed. Holder: cap128-dev3, pid 544711, gate at 3f113aeb since 2026-12-13T22:29:50Z. The holder process was alive when checked (35 min elapsed). No wait loop, and the lock was not removed.
- Pending: the two candidate runs, in order. (1) The gate form: taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true with the default and skip-guard reporters and a json output; then N from the json, then node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count N. (2) taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1. The runner is /tmp/claude-1000/s/316987055407/scratchpad/cap136-dev/gate-run.sh. It makes one mkdir attempt, takes and releases the lock itself, and never waits.
- Expected totals: 341 files and 9087 tests (base 340 and 9084, plus this file and 3 cases). UNKNOWN - verify until both runs pass.
- Board: the row stays in Ready for Dev (In Development is at WIP 3/3).

Not checked: the full gate and npm test at the candidate (lock); CI on ubuntu-latest and macos-latest, including the new test on a case-insensitive disk (not reachable on this host); the NFR-13 status word, which BA/PM re-judges at Done; R-136-2 until CAP-036 to CAP-038 add kit/workflows/.
