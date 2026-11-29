---
id: 20261129T223356Z-orchestrator-decision-0449f919
kind: decision
by: orchestrator
at: 2026-11-29T22:33:56.077Z
verified_by: 
confidence: high
refs:
  - NFR-15
  - CAP-010
  - ADR-0006
  - P3
supersedes: 
seal: sha256:1fa830d6b9011ef33469869b957a058c7aa6110a2f276145027f46aa637a8904
---

Owner decision 2026-11-29 22:3x UTC: P3 APPROVED ("P3 yes"). Proposal: gf-arch44 note 20261129T200036Z-architect-design-decision-05c08507, section "PROPOSAL P3, for the owner"; routing note 280f8f95.
- NFR-15 target is restated to the files the core writes, in the densest shape it writes (position version 16777216 bytes cash rows only; policy version 6291456 bytes most sleeves short ids; state.yaml and config.yaml 65536 bytes; instruments.yaml at its 16777216 bound in its writer's shape, the CAP-010 JSON-flow master standing in until CAP-011). A file the core did not write is outside the target.
- Accepted risk (owner, MEDIUM, availability only): a hand-placed or hand-edited book file over about 3 MiB in a dense YAML style can make a reading command abort on heap (SIGABRT / exit 134, no JSON result); nothing is written. Open until P4 (a streaming parse-work budget before parseBook builds the document) ships; P4 must ship before the first ticket that runs a book-reading command unattended is pulled.
- Routing: Architect gf-arch49 rewrites NFR-15 Target and Known gap, the nfr-catalog line and the ADR-0006 gf-arch41 NFR-15 line ("owner-approved 2026-11-29"); no other ADR line changes, the write cap and every read bound stay. BA/PM gf-plan52 adds CAP-010 criterion 26 (gf-arch44 note wording) for CAP-010's rework round. P4 is filed as a design subtask after cap-075-sec reports, since the nested-key DoS ruling may share the same parse-work budget.
