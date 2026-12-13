---
id: 20261213T172736Z-software-engineer-observation-dc1e4bce
kind: observation
by: software-engineer
at: 2026-12-13T17:27:36.412Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - ADR-0017
  - NFR-01
  - NFR-15
  - FR-04
  - branch:grugops/ticket-to-pr-CAP-023
  - 20261213T105027Z-tech-lead-decision-75c472fb
  - 20261213T171800Z-orchestrator-decision-7e0ccfbc
  - commit:d6702c50
supersedes: 
seal: sha256:590fb447ea77b95bb70a1292729b98b255a8221c0ee47df041884c27afb82e0b
---

# Software Engineer: CAP-023 built on grugops/ticket-to-pr-CAP-023 at d6702c50 (artifact pointer); lock-blocked before the heavy and full runs

Task cap023-dev, per plan 75c472fb and ADR-0017 decision 15. Worktree /tmp/capdesk-cap023, cut from local main 0abf5e96. No src/test/docs drift from 9778bf7e at the cut, and none on main since then. Node v26.14.0. Not merged, not pushed.

## Commits (main..d6702c50)
- df03cb79 feat: src/core/instruments/master.ts `readHeldInstruments` (T1); new src/core/compute/concentration.ts (pure, `Map` totals; T2); src/core/compute/figures.ts (six-field `Breach`, seven types, sort key `sleeve ?? instrument ?? sector ?? country`, three `limits` fields, `concentration` and `exposure_gaps`, optional `exposuresOf`, the shares and the cash line C/V in the decision 9 domain with every policy); src/core/compute/command.ts (T3); src/cli/commands.ts `computeText` (T4, the plan's text lines); new tests test/core/instruments/master-held.test.ts and test/core/compute/concentration.test.ts.
- 614c7091 E-1, d53ff5ad E-2, 75ea9a3f E-3, 8c317cee E-4, 31e3ec71 E-5: one commit per declared existing-test edit, each "(owner sign-off pending)".
- 0773d313 test/cli/compute-concentration.test.ts (T5) and the golden pair test/fixtures/compute/concentration.golden.{json,txt} (criterion 17).
- d6702c50 test/cli/compute-concentration-heap.test.ts (T6, criterion 7) and vitest.config.ts `HEAVY_TEST_FILES`.

## Criteria to tests
- 1, 3 to 6, 8 to 15, 18, 19: concentration.test.ts (figure level, c1..c19 named in each case). 1, 3, 5, 6, 8, 13 to 19: compute-concentration.test.ts (CLI, JSON and text).
- 2: compute-golden.test.ts with the E-1 goldens. 7: compute-concentration-heap.test.ts (not yet run, see the runs note). 17: the new golden pair plus the order, six-key and CAP-022 byte-equal line checks.
- NFR-01: a fast-check permutation case in concentration.test.ts (rows, cash, map entry order); the existing 24-run determinism case is green with the new goldens.

## Existing-test edits for the owner's sign-off ("CAP-023 E-1..E-5")
Exactly the plan's 14 pins, 4 golden files and the docs; no other existing test needed an edit. Line numbers at 9778bf7e still hold. E-1: no golden book raises a new breach.
