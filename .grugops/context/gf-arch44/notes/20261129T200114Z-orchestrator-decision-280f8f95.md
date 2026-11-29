---
id: 20261129T200114Z-orchestrator-decision-280f8f95
kind: decision
by: orchestrator
at: 2026-11-29T20:01:14.118Z
verified_by: 
confidence: high
refs:
  - NFR-15
  - CAP-010
supersedes: 
seal: sha256:8a3e24313f30f67bea4237c5147c99cc1afbd7c837c57338ae00edf34cc56bcf
---

Routing after gf-arch44 (Architect note 20261129T200036Z-architect-design-decision-05c08507), 2026-11-29.
Accepted as within the rules: the NFR-15.md edits (test fixture now cash rows only, corrected headroom figure, a "Known gap (gf-arch44)" bullet, an Evidence pointer; target unchanged) and the gf-arch44 ADR-0006 amendment and measurement lines.
For the owner (next report): P3, restating NFR-15 to "the largest file the core writes, in the densest shape it writes", and accepting the hand-placed-file gap until P4 (a streaming node-count budget, its own design subtask). The Architect recommends P3; the Orchestrator agrees.
- Fallback (a): a policy-only 8 MiB read bound plus a matching write cap. It is a rule change and closes only the engineer's case.
- The gap: a hand-placed dense YAML file over about 3 MiB makes a read command abort on heap. No JSON result, nothing written. Deadline: before the first ticket that runs a book-reading command unattended is pulled.
- The Orchestrator rates it MEDIUM: an availability/robustness risk only, with no data loss and no wrong output. It is not accepted under the delegation, because accepting it means narrowing an NFR target, which belongs to the owner.
CAP-010: its rework round (after CAP-075 merges) adds criterion 26 if the owner approves P3. Otherwise it ships policy-heap.test.ts as recorded evidence, and the owner accepts the gap explicitly at merge.
Positions note for CAP-074: its boundary case stays as planned. NFR-15 evidence for positions comes from CAP-017, CAP-020 and CAP-062, with cash-only fixtures.
