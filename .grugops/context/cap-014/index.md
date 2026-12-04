<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-014

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-01T20:11:54.829Z | decision | software-engineer | high |  | CAP-014 built (subtask cap-014-dev, mid). Branch grugops/ticket-to-pr-CAP-014 from local main df8f6f1. Commits: c57ac94 (red: test/examples/book.test.ts, 18 tests, all failing against an empty examples/book/), 5067a10 (green: the fixture, 18/18). Head 5067a10. Never pushed, main untouched. |
| 2026-12-01T20:22:43.492Z | decision | qe-e2e | high |  | CAP-014 QE (subtask cap-014-qe) on grugops/ticket-to-pr-CAP-014 head 5067a10 (base df8f6f1). Verdict: PASS-WITH-GAPS. Every Scope bound and acceptance criterion holds. Two required fixes (R1, R2) are wording and model fixes only; no figure changes. |
| 2026-12-01T21:03:30.305Z | decision | software-engineer | high |  | CAP-014 fix (subtask cap-014-fix) on grugops/ticket-to-pr-CAP-014: head d6546cf, base df8f6f1. Fast-forwarded to QE's 8fed7a9, then one commit d6546cf. Both QE required fixes (R1, R2) are done; no fixture figure moved; no merged test changed. |
| 2026-12-04T12:34:02.450Z | observation | uat-planner | high |  | CAP-014 owner acceptance at d6546cf. Goal: one reusable synthetic fixture with one intentionally visible drift breach. Use only examples/book and the passive-core preset in a fresh scratch book. Review file inventory, two account CSVs with ISINs, no discoverable harness adapters, and full valuation price/FX coverage. The README should show four sleeve weights summing to 1.0000, cash 0.0566, one equity-em relative-band breach and one look-through coverage gap. Expected: policy validation with the included instruments exits 0. Evidence: test/examples/book.test.ts and book-qe.test.ts, 28 tests backed by the same-head gate (note b4a7c5a6). CAP-022 owns the compute parity assertion and CAP-043 owns live harness setup. Exit: owner accepts the fixture and the intentional breach at d6546cf. Rollback during acceptance: discard the scratch book and withhold acceptance. |
| 2026-12-04T12:41:20.784Z | observation | orchestrator | high |  | Trace UAT-014 to the CAP-014 pack in note 9c76cb0b and the fixture and tests verified at d6546cf. Owner acceptance remains pending. |
