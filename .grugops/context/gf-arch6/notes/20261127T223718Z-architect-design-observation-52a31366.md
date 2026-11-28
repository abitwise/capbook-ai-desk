---
id: 20261127T223718Z-architect-design-observation-52a31366
kind: observation
by: architect-design
at: 2026-11-27T22:37:18.451Z
verified_by: 
confidence: high
refs:
  - ADR-0023
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - ADR-0018
  - ADR-0002
  - ADR-0007
  - ADR-0008
  - ADR-0011
  - ADR-0012
  - ADR-0013
  - ADR-0014
  - ADR-0021
  - CAP-001
  - CAP-005
  - CAP-020
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - EPIC-001
  - memory-bank/30-architecture.md
supersedes: 
seal: sha256:f82c9075346e48bb6dbd25dc76a7422570aeac39302569382734d3182d1402b5
---

gf-arch6 artifacts and handover (Architect/Design). Recorded as an observation, because this scripted host refuses artifact-ref. Nothing committed.

New ADRs (template sections: Status, Context, Decision, Alternatives, Consequences, Rollback):
- memory-bank/50-decisions/ADR-0023-one-artifact-chain-per-run-and-kind.md (SA-Q32, ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED). Decision note 20261127T223659Z-architect-design-decision-61befac5.
- memory-bank/50-decisions/ADR-0024-run-writes-under-a-pending-edit.md (SA-Q33). Decision note -c3d7f3d9.
- memory-bank/50-decisions/ADR-0025-mapping-proposals-and-same-run-subjects.md (SA-Q37, SA-Q38). Decision note -386bf243.
- memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md (all the unnamed codes). Decision note 20261127T223700Z-architect-design-decision-0ad9468e.

Amended in place:
- ADR-0018 (SA-Q34; Decision 4, Decision 7, a test line). Note -4c8aaa95.
- ADR-0002 (Math class, sqrt record, `**` rule, floor additions, `tools/grugops/` ignore). Note -9aa31708.
- Status pointer paragraphs only, no decision text changed: ADR-0007, ADR-0008, ADR-0011, ADR-0012, ADR-0013, ADR-0014 (whose open Consequences line on duplicate rows and row currency is now struck through) and ADR-0021.
- memory-bank/30-architecture.md: the ADR index sentence.

Not touched: tickets, board, FEAT files, NFR files, nfr-catalog (no NFR target changed, no new NFR), code.

Handover:
- System Analyst, `## Behavior` only: replace the UNKNOWN - verify code cells and the SA-Q32/33/34/37/38 open rows in FEAT-001, FEAT-003, FEAT-004, FEAT-005 and FEAT-006, and add the mapping proposal to the FEAT-002/FEAT-003 import gate steps. The list is in the ADR-0026 note.
- BA/PM: Architect defaults you may change:
  - compute refused with no policy head (POLICY_HEAD_NONE);
  - a trade batch dated the same day as a touched account's snapshot is allowed.
  Also: one more owner-visible item (the mapping file) at import gates that add mappings (ADR-0025, NFR-11). The ticket text for CAP-017, CAP-018, CAP-012, CAP-027, CAP-026, CAP-033, CAP-009, CAP-007, CAP-021, CAP-022 and CAP-006 should pick up the new codes and rules. This subtask did not edit tickets.
- CAP-001 reviewer: change the eslint.config.js ignore from `tools/` to `tools/grugops/` (ADR-0002, gf-arch6). Optionally add the `**` ban in src/core/model (with the decimal.ts exception); otherwise CAP-005 owns it. The Math additions are ratified as written.
- Not decided, out of this scope:
  - package.json in CAP-001 has no `files` field, so an npm pack would include tools/, memory-bank/ and the kit files. That is for the publishing decision (O-7, M6), UNKNOWN - verify.
  - The ADR-0021 24 KiB Compliance-pack question stays UNKNOWN - verify, unchanged.

Nothing here is a one-way or costly decision: every rule is code or an additive field, rolled back by superseding the ADR. So none is BLOCKED and no human is needed. No board move: no ticket sits in In Design for this subtask.
