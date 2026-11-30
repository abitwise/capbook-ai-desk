---
id: 20261130T074539Z-orchestrator-decision-020fae18
kind: decision
by: orchestrator
at: 2026-11-30T07:45:39.102Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - K1
  - K2
  - R2
  - P4
  - CAP-010
  - CAP-011
  - CAP-076
  - CAP-008
  - CAP-078
  - CAP-080
supersedes: 
seal: sha256:d20baec85c407775b5d6d2b5650be9462ae2021e01c51eb49cbb0b6c6a9b94b9
---

Owner decisions, 2026-11-30 (owner's words: "pushed main, R1 A, R2 yes, P4 A").
1. Push: origin/main == ba6a8ac (verified after fetch). Batches 11-14 published; CAP-076, CAP-008, CAP-078 and CAP-080 closed In UAT -> Done; 4 Done rows rolled to the archive.
2. R1 (CAP-075 Security note 43a36607, HIGH): option A. K1 is APPROVED and folds into CAP-075: parseBookPasses gains a pass after the alias pass and before toJS that refuses any map key that is a list or map ({ok:false, reason:"a map key is a list or map", line of the key node}); callers keep CONFIG_INVALID (with line) / FILE_MODIFIED. It replaces the criterion 8 key-anchor pass and ANCHOR_NAME_REJECTED. CAP-075 goes back to the Tech Lead to re-plan after the Architect's ADR-0001 line and BA/PM's criteria.
3. R2 ("R2 yes", answering the Orchestrator's item 3 "accept R2 as MEDIUM, and put K2 in the same hardening ticket"): R2 accepted as MEDIUM, owner as risk owner; the fix (uniqueKeys:false plus an O(n) duplicate pass copying yaml's equality, the Architect's preferred form) and K2 (refuse keys that collide once converted) go into one hardening ticket. Deadline: merged before the first command that reads a 1 MiB input file (CAP-010, CAP-011, CAP-020). The Orchestrator reads "R2 yes" as covering K2 because item 3 asked both together, and says so to the owner.
4. P4 (gf-arch50 note 58e2b2b1): option A APPROVED. A streaming weighted yaml-Lexer pre-pass before parseDocument, budget 144179200; every version writer runs the same check on its built bytes (VERSION_TOO_LARGE, second message), so the densest core-written cash version tops out near 14.56 MiB; the 16 MiB byte cap stays. No new error code. Consequences: CAP-010 criterion 26's instruments.yaml fixture must shrink below the P4 limit (about 5.9 MiB JSON-flow); CAP-011 needs the same write-side check.
Routing: Architect gf-arch57 writes the ADR-0001 / ADR-0006 / ADR-0026 / NFR-15 lines for K1, the R2 fix and K2, and P4 (one pass order); then BA/PM re-words CAP-075 (K1), cuts the R2+K2 hardening ticket and the P4 ticket(s), and amends CAP-010 criterion 26 and CAP-011; then the Tech Lead re-plans CAP-075.
