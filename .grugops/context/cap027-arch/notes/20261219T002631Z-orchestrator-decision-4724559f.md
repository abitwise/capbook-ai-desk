---
id: 20261219T002631Z-orchestrator-decision-4724559f
kind: decision
by: orchestrator
at: 2026-12-19T00:26:31.127Z
verified_by: 
confidence: high
refs:
  - CAP-027
  - CAP-018
  - 0277a432
  - 5c903094
supersedes: 
seal: sha256:cc790dbb55db87feafa33d7ac61eb555c5fd2dc48d6e37b729892ac9dcd13bb9
---

Routing: design pass for CAP-027 (Compliance Checker pack builder).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-027.md`; your notes 0277a432 (context `arch-artid`), 6b6c2aa7 (`packs-arch`) and 3f34ebd0 (`arch-prev168`); CAP-028 plan 7d9f059c with e85d92a5; BA/PM notes ad3a459f (`packs-ba2`) and 5c903094 (`ba-lock`).

**Task.**
1. Criterion 17 leaves two things to this pass: the path form of a Compliance `--subject`, and the error code for a subject that does not fit it. Fix both, with the source.
2. Two import sources with identical mapping bytes in one run share one `<id16>`, so a `PASS` on one covers the other. Say whether that is a fault or correct as it is, and what CAP-018 and CAP-027 do about it.
3. Say what the builder needs that does not exist yet (the mapping reader, what `PackInput` gains, the run's proposals), in which ticket each belongs, and what can be built before CAP-031 and CAP-050 merge.

**Stop line.** A change to an accepted ADR decision or to a criterion goes to the owner: draft it in your note only, and end with the question in plain words.

**Limits.** Read-only on code, ADRs, tickets and the board. **Run no tests until the batch 54 gate is over.** Do not commit.

**Hand-back.** One note in this context (`cap027-arch`), then run `claim.js done cap027-arch`.
