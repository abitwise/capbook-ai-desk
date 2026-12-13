---
id: 20261213T165112Z-tech-lead-observation-a50931c3
kind: observation
by: tech-lead
at: 2026-12-13T16:51:12.854Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0001
  - CAP-112
  - NFR-15
  - branch:grugops/ticket-to-pr-CAP-024
  - test/cli/run-heap.test.ts
  - 20261213T164900Z-orchestrator-decision-f3d15467
supersedes: 
seal: sha256:59adf90b0375c61e87ecdc6909804f00f48d2fef27d5bdc564c316d5f19e49e4
---

# Tech Lead: CAP-024 cap-024-tl3 base facts for the c19 timeout ruling (read at dd42f2d3, nothing run)

Worktree `/tmp/capdesk-cap024`, branch `grugops/ticket-to-pr-CAP-024`, head dd42f2d3, clean.

- **ADR-0001 row "Heavy-child test harness" (gf-arch72), rule (4):** "A heavy child's SIGKILL timer is a safety net of 120 s ... The test's own timeout is above the sum of its children's timers plus the parent's work." Rule (5): maxRSS and wall time are recorded and never asserted. Rule (6): a heap abort or a kill at the safety timer stops the ticket for the Architect.
- **CAP-112 rule (retained), criterion 3:** the 4x-alone / 2x-hosted sizing with the 10000 to 60000 band applies to "a selected test" of the survey. CAP-135 to CAP-140 applied it to light cases only. Its "over 60000 gets no timeout, a finding for the Tech Lead" line is about light cases.
- **Heavy-file precedents at dd42f2d3 (none uses the 60000 cap for a child-bearing step):**
  - `test/cli/compute-heap.test.ts`: the same `spawn` helper (kill `timeout: 240_000`, :176); 2 children (builder plus `compute`); test timeout `600_000` (:233) = 2 x 240_000 + 120_000.
  - `test/cli/positions-diff-heap.test.ts`: kill 240_000; test 600_000.
  - `test/cli/instruments-heap.test.ts` and `test/cli/prices-heap.test.ts`: `KILL_MS = 120_000`; `timeout(n) = n * KILL_MS + 60_000 + 120_000`.
  - `test/cli/positions-import-heap.test.ts`: builder kill 600_000, run kill 120_000, `timeout(n)` above their sum.
  - `test/cli/policy-heap.test.ts`: kill 120_000; tests 300_000.
- **`test/cli/run-heap.test.ts` at dd42f2d3:** `spawn` kill timer `240_000` (:188, copied from compute-heap). c19 `beforeAll` `60_000` (:222, 1 builder child); c19 `it` `60_000` (:259, 1 child); c20 `beforeAll` `10_000` (:327, no child, in-process); c20 `it` `20_000` (:372, 3 children). So three child-bearing steps declare less than their children's kill timers: rule (4) does not hold for them.
- **vitest 5.1.2 on a synchronous child:** `execFileSync` blocks the event loop, so the test timer cannot fire while a child runs. On return, `withTimeout`'s `resolve` checks `deadline.exceeded()` and fails the test (`node_modules/vitest/dist/chunks/run.zBhXlcZQ.js:3359-3368`, vitest issue 2920). So on a child-bearing step the declared timeout never stops a hang (the 240_000 kill timer does) and acts only as a wall-time assertion after the fact.
- **Hosted speed:** CAP-135 measured hosted macOS at a median 2.89x (max 6.20x) of hosted Ubuntu. The local-alone to hosted factor is `UNKNOWN - verify`. c19's measured margin to 60_000 is 2.7x (test) and 3.6x (hook).
- **c20 one-test restructure:** `test/helpers/book.ts:35` has a global `afterEach` that removes every temp dir `tempDir()` made, after each test. So a book built in `beforeAll` lives only through the first `it` (c19 relies on this, with one `it`). `snapshot()` (:90) includes `head` and `commits`, so the (a) check covers git HEAD.
- **Guards:** no test under `test/build/` reads the run-heap timeout literals. `.github/workflows/ci.yml:23` job `timeout-minutes: 75`.
