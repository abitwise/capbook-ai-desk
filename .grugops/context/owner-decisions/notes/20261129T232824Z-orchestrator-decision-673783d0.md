---
id: 20261129T232824Z-orchestrator-decision-673783d0
kind: decision
by: orchestrator
at: 2026-11-29T23:28:24.716Z
verified_by: 
confidence: high
refs:
  - P4
  - NFR-15
  - CAP-010
  - CAP-011
supersedes: 
seal: sha256:40ca6f2eb247b6bf24abff8f076700160e8980715607eb524d3cfe5aa4cf0248
---

Routing after gf-arch50 (Architect note 20261129T232741Z-architect-design-decision-58e2b2b1). PROPOSAL P4 is queued for the owner; nothing is built or ruled.
- P4: one streaming yaml-Lexer pre-pass before parseDocument, weighted per token, budget 144179200 (1408 MiB-units); refusal reuses callers' codes with fixed reason "the file needs more parse work than the limit allows"; no new code. Option (A), recommended: every version writer runs the same check on its built bytes (VERSION_TOO_LARGE, second message), so the densest core-written cash version tops out near 14.56 MiB. Alternative (C): raise NFR-15 to 2048 MiB, budget 1856.
- Rule change: P4 newly refuses files that parse today (e.g. a 3 MiB zeros list; a hand-placed cash version over about 14.56 MiB). Owner decision.
- Conflict to resolve if P4 is approved: CAP-010 criterion 26's instruments.yaml fixture (>= 16777088 bytes, JSON-flow) would be refused; the largest JSON-flow master P4 accepts is about 5.9 MiB. Criterion 26 stands as written until the owner rules P4. CAP-011 would need the same write-side check (its write cap is UNKNOWN - verify).
- P4 bounds neither R1 (K1) nor R2; the note gives the recommended pass order if all are approved.
- NFR-15 retitled (within P3). The Orchestrator recommends P4 option (A), behind K1 in priority; deadline per P3: before the first ticket that runs a book-reading command unattended is pulled.
