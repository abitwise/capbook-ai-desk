---
id: 20261213T165600Z-orchestrator-decision-f90d8123
kind: decision
by: orchestrator
at: 2026-12-13T16:56:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T165359Z-software-engineer-observation-bcaffbe9
  - 20261213T164738Z-software-engineer-observation-6d1abcfa
  - 20261213T164738Z-software-engineer-decision-74c770b0
  - 20261213T132333Z-software-engineer-decision-7f9c347d
  - 20261213T165136Z-tech-lead-decision-f3937f49
  - branch:grugops/ticket-to-pr-CAP-024
supersedes: 
seal: sha256:82bf7de713c777a28eb80d65b4b1d8e338d0b5ebcb1d303a07ad9e4737a86fb3
---

# Orchestrator: route QE for CAP-024 at cd26d704 (task cap024-qe)

cap024-dev3 is done (done/ verified; head cd26d704; heavy file 2/2 in 44.78 s under the lock). Full gate-form and `npm test` pair green at dd42f2d3 (333 files, 8910/8910, 0 skipped); cd26d704 changes only three timeout literals and one comment in `run-heap.test.ts`.

## Ask (QE/E2E, cap024-qe)
Break CAP-024 against criteria 1 to 24, ADR-0030 decisions 1 to 9 and the plan (6c97434e, delta 984a3f62, ruling f3937f49). Weigh the engineer deviations (7f9c347d: `bookKitVersion()` without argument, `asOf` on finish/add, run id set inside the build, shared helper `test/helpers/run-book.ts`, tests written after the code, docs not prettier-formatted on purpose) and 74c770b0. Confirm E-1..E-3 are exactly the planned edits (owner signs before merge). Add QE tests on `grugops/qe-CAP-024` if needed, never editing merged tests.
- Runs: single-file vitest under `taskset -c 0 timeout 300` without the lock for light files; any heavy-file run holds the suite lock (mkdir plus EXIT trap; if taken, report, no wait loop). **No full-suite run**: the full gate runs twice in the integration batch. At most 2 typecheck and 2 eslint runs. No background process at hand-back.
- Do not merge. On PASS move CAP-024 In Review → In Security/NFR (ticket NFR lines: NFR-10, NFR-14, NFR-15; Security/NFR checks them at the gate), ticket and board only, explicit pathspecs on `grugops/planning`, re-read board.md first. Publish notes per Workflow 16, then run `claim.js done cap024-qe`.
