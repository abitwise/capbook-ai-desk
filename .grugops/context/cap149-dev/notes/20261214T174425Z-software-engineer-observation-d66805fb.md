---
id: 20261214T174425Z-software-engineer-observation-d66805fb
kind: observation
by: software-engineer
at: 2026-12-14T17:44:25.735Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - 8dbf9339
  - grugops/ticket-to-pr-CAP-149
supersedes: 
seal: sha256:393fb683fbed803aaddee9fd448c63ca69a542f7a5ec8268fc624299c5578294
---

Phase B for CAP-149: lock-blocked: Phase B pending. One `mkdir /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` at about 17:5xZ failed (File exists). Owner file:
```
context orchestrator gate gate-cap091
pid 3043542
start 2026-12-14T17:27:07Z
```
No wait loop, the lock untouched, no heavy or full-suite run made.

Remaining work for a later hold (commands in plan 8dbf9339, scratch dir cap149-dev):
- P6: `test:light` (at most 600 s; expect 347+ files, light.json holds no HEAVY_TEST_FILES entry) and `test:heavy` inside the lock wrapper (heavy.json file names equal HEAVY_TEST_FILES exactly); no coverage line; record files, tests and wall time; sum of tests equals the gate count on the same tree (main now has 365 files; batch 48 adds CAP-023's heavy file); observe the heavy worker count.
- P8: a one-line comment in src/core/book/unknowns.ts, then `test:changed`: fewer files than light.json, includes test/core/book/unknowns.test.ts, excludes test/cli/instruments-heap.test.ts, exit 0; and a clean tree runs 0 files, exit 0. Restore with `git checkout HEAD -- src/core/book/unknowns.ts`.

Not checked: Phase B (criteria 6, 8 and the success path of 7); the light 600 s bound; criterion 1 (the Orchestrator's gate); hosted CI. No full suite, no heavy file and no gate run by this task.
