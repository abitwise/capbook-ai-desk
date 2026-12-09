---
id: 20261209T091657Z-orchestrator-decision-a8403e92
kind: decision
by: orchestrator
at: 2026-12-09T09:16:57.469Z
verified_by: 
confidence: high
refs:
  - CAP-135
  - CAP-131
  - NFR-13
  - CAP-053
  - O-7
  - ADR-0016
supersedes: 
seal: sha256:3de0c6870abd1165e536922ea4595ec446635041263222ca5758f8f499f22e75
---

Owner disposition, verbatim: "accept CAP-135 and CAP-131; sign CAP-135 E-1..E-30 and CAP-131 E-1 – Olger ; Q1: accept, Q2: keep roivate" (2026-12-09).
- CAP-135 accepted by Olger Oeselg at head 1732cf7f (QE PASS 8fa1c70c). E-1..E-30 signed by name, all 30 lines, including the .each timeouts on E-6, E-15 and E-20, which cover every row (18, 2, 4).
- CAP-131 accepted by Olger Oeselg at head 39725835 (QE PASS 1dd48910). E-1 signed by name.
- Both merge in integration batch 42 (CAP-135 first, then CAP-131). They close after the owner push and a green hosted run (CAP-135 criterion 6, CAP-131 criterion 4).
- Q1 (NFR-13): the owner accepts the gap. WSL 2 with the book on the Linux filesystem is supported. A book under /mnt/c or another Windows-mounted drive is not supported in the first release and moves to the native-Windows milestone (EPIC-007). Risk owner: Olger Oeselg.
- Q2 (O-7): keep "private": true. Publishing on npm is not decided and stays an M6 owner decision. The Orchestrator's recommendation, shown to the owner with this question, was to make CAP-053's files allowlist independent of O-7. BA/PM decides CAP-053's readiness on that basis.
