---
id: 20261215T052527Z-software-engineer-observation-2a6e9268
kind: observation
by: software-engineer
at: 2026-12-15T05:25:27.995Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - 8dbf9339
  - grugops/ticket-to-pr-CAP-149
supersedes: 
seal: sha256:eff220ce3c9625938eeda6163c806b5172654e21ffc35727463cedf2a01a65c3
---

CAP-149 Phase B, P6: PASS. Tree /tmp/capdesk-cap149 at 9b64e42a (clean before and after), Node v26.14.0, taskset -c 0, --maxWorkers=1, NODE_OPTIONS=--max-old-space-size=4096, no --coverage. Raw JSON and logs in the session scratchpad cap149b/.

| run | files | tests | passed | failed | skipped/todo | exit | wall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| test:light | 348 | 9278 | 9278 | 0 | 0 | 0 | 428 s (vitest 426.9 s) |
| test:heavy | 18 | 120 | 120 | 0 | 0 | 0 | 1397 s (vitest 1396.7 s) |
| light + heavy | 366 | 9398 | 9398 | 0 | 0 | | |
| gate-cap149 full run, same tree | 366 | 9398 | 9398 | 0 | 0 | 0 | |

- Counts add up exactly to the full run (366 files, 9398 tests).
- light.json holds none of the 18 HEAVY_TEST_FILES; heavy.json file names equal the HEAVY_TEST_FILES list exactly (18 of 18, set equal).
- Neither log has a coverage report line (the only "coverage" text is a test title, "criterion 11: coverage is decided on the counts").
- test:light 428 s is within the 600 s bound. (Ticket said 347 files at batch 47; 348 now because the base moved.)
- Heavy ran with --maxWorkers=1 (pool of one); no separate worker-count observation was made.
- Skip guard: not re-probed (P3 covers the mechanism).
