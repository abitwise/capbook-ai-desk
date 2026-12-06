---
id: 20261204T123402Z-uat-planner-observation-9c76cb0b
kind: observation
by: uat-planner
at: 2026-12-04T12:34:02.450Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - UAT-CAP-014
supersedes: 
seal: sha256:f1b5c525af4d4a84d3528964fb28cde0dce649307487c14a33e92328c0e05b7d
---

CAP-014 owner acceptance at d6546cf. Goal: one reusable synthetic fixture with one intentionally visible drift breach. Use only examples/book and the passive-core preset in a fresh scratch book. Review file inventory, two account CSVs with ISINs, no discoverable harness adapters, and full valuation price/FX coverage. The README should show four sleeve weights summing to 1.0000, cash 0.0566, one equity-em relative-band breach and one look-through coverage gap. Expected: policy validation with the included instruments exits 0. Evidence: test/examples/book.test.ts and book-qe.test.ts, 28 tests backed by the same-head gate (note b4a7c5a6). CAP-022 owns the compute parity assertion and CAP-043 owns live harness setup. Exit: owner accepts the fixture and the intentional breach at d6546cf. Rollback during acceptance: discard the scratch book and withhold acceptance.
