---
id: 20261201T140925Z-orchestrator-decision-6e0e0669
kind: decision
by: orchestrator
at: 2026-12-01T14:09:25.560Z
verified_by: 
confidence: high
refs:
  - CAP-119
  - ADR-0001
supersedes: 
seal: sha256:bf76786caf63530be3800c3aff02c86b79d261be4d87a84af25a61e27d339ae9
---

Owner ruling, 2026-12-01 (owner message: "sign CAP-119 O-1..O-2").

CAP-119 O-1 (vitest.config.ts: insert "test/core/model/parse-work-calibration-p4b-2.test.ts" into HEAVY_TEST_FILES between lines 11 and 12 at 2f28161) and O-2 (the split after shape 28 "doc-starts", 29 + 33 tests, helpers copied, writer test stays; exact ranges as in CAP-119 after gf-plan87, note cf509dfa) are signed by the owner as one set. Merge after CAP-118 and the CAP-119 gate. Dispatch at mid when an In Development slot opens.
