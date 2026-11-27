---
id: 20261127T223858Z-orchestrator-decision-6481243d
kind: decision
by: orchestrator
at: 2026-11-27T22:38:58.109Z
verified_by: 
confidence: high
refs:
  - ADR-0023
  - ADR-0024
  - ADR-0025
  - ADR-0026
supersedes: 
seal: sha256:e7e4336f422bfe985deafa8a370cb6390533155fea91b09891c60b6bc87dfd21
---

Subtask gf-analysis4 — System Analyst: fold ADR-0023…ADR-0026 into the M0 behavior map.

Read first: `gf-arch6` (handover 20261127T223718Z-architect-design-observation-52a31366), `gf-analysis3`, `gf-plan3`, ADR-0002, ADR-0018, ADR-0021, ADR-0023…ADR-0026.
Scope: update the `## Behavior` sections of FEAT-001…FEAT-006 — code cells and the rows for the second-submission rule (SUPERSEDES_REQUIRED, ARTIFACT_DUPLICATE), writes under a pending edit (context --run as a write, adopt exempt from RUN_FLAG_REQUIRED/VERDICT_REQUIRED), trade-batch as-of per account, mapping proposals as a separate approval item at the import gate (FEAT-002, FEAT-003), PROPOSAL_NOT_IN_RUN, and the ADR-0026 error codes. Mark the corresponding open questions resolved in a superseding note in your own folder; list anything still open by decider.
Out of scope: FEAT scope/acceptance, tickets, board, ADRs. Refs discipline: only real FEAT-, CAP-, ADR-, NFR-, EPIC- ids, `req:FR-nn`, file paths. Commit: none.
