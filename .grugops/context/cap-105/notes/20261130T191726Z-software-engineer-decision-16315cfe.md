---
id: 20261130T191726Z-software-engineer-decision-16315cfe
kind: decision
by: software-engineer
at: 2026-11-30T19:17:26.035Z
verified_by: 
confidence: high
refs:
  - CAP-105
supersedes: 
seal: sha256:a67e26ad3809182bfab2804a0e1d0e2636be1f9745cadbb2b758e22704aa2d26
---

QE gap Q105-1 closed on grugops/ticket-to-pr-CAP-105, new head 462e5d9045c827b6517154e250dedbcfe60ddebd (one commit on b3a4e49). Comment and title text only, in test/helpers/cap097.ts and test/cli/cap097-hints.test.ts:
(a) T3 doc: "(unchanged)" became "(the G2 text)".
(b) T4 doc now excludes strategy.md (T7) and .capdesk/config.yaml (T3).
(c) FIFO strategy.md test title: T4 became T7 (the test asserts T7).
(d) file header now names T7 at strategy.md and T4 at every other FILE_MODIFIED (reflowed comment lines).
No expect line, constant value or import changed.
Gate: npm ci, lint and typecheck clean; vitest 6450 passed, 0 failed, numPendingTests + numTodoTests = 0; skip-integrity --skip-count 0 "No findings."
Not checked: the doctor.test.ts "install list shape" load flake did not occur in this run.
