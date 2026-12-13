---
id: 20261213T101244Z-ba-pm-decision-1de2eab4
kind: decision
by: ba-pm
at: 2026-12-13T10:12:44.263Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - EPIC-001
  - FEAT-005
  - CAP-022
  - CAP-010
  - CAP-082
  - ADR-0006
  - ADR-0017
  - ADR-0026
  - ADR-0001
  - FR-05
  - NFR-03
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:0e64c161e538accb22d51501f98f9d883ac5c4aacbcda678e133aa6a4862ab54
---

# BA/PM: CAP-024 Definition of Ready re-check: NOT READY, stays in Backlog

Checked against agent-factory/checklists/definition-of-ready.md at local main 723a7d89 (2026-12-13).

## Verdict
Not ready. CAP-024 stays in Backlog, so the board does not change. The check that fails is "no major unresolved blocker". The gf-plan73 blockers (CAP-010 in Review, CAP-022 in Backlog) are cleared, because both are Done. What blocks the ticket now is 4 open design questions, owned by Architect/Design.

## Folded in from what the dependencies shipped
- ADR-0006 lists the manifest field `prices`. ADR-0017 decision 13 says that field calls the one selection builder. No criterion tested it, although CAP-022 was listed as a dependency for it. Added a scope bullet and criterion 12: on a book with every head present, the manifest's `prices` equals `data.inputs.prices` from `compute --as-of <d> --json`, and a close dated after `<d>` leaves it unchanged. That case needs no new design.
- The Dependencies section now names what was shipped: CAP-010 `readHeads`, CAP-007 config `dispatch` and its codes, CAP-022 `buildSelection` and the prices readers, and CAP-082 `nextNumber` (covers `policy` and `positions` only).

## Open for the Architect (do not decide in BA/PM)
- A1. What `prices` holds when the policy head or the positions head is missing (criterion 7, and the two cases where only one head is missing). The choices include `null` and the id of the empty selection. ADR-0026 says only that missing *version ids* are `null`.
- A2. Whether `run start` reads the policy version, the position version, `prices/` and the prices files (the ADR-0017 d14 order) to build the selection. If it does, where a read fault sits in the ADR-0026 write order, relative to the config check, `RUN_OPEN` and `DISPATCH_REQUIRED`, and whether the fault refuses the command or is recorded. NFR-15 applies to the read.
- A3 (carried from gf-plan73). Whether the CAP-082 S80-1 rule covers the `runs/<NNNN>` number when `runs/` cannot be listed.
- A4 (carried from gf-plan73, narrowed). ADR-0001 gf-arch42 already sends the manifest reader through `parseBook`. Open: the code the reader gives on a fault, whether the 16777216-byte read bound covers it, and whether a write cap covers the manifest writer.

## Unchanged
The ADR-0006 manifest field line has not been edited since gf-plan10. Size M is kept, `UNKNOWN - verify` after A2. Priority is P1. Problem, scope, INVEST shape, criteria 1 to 11, NFR-03, NFR-04, NFR-14 and the test notes all hold.

## Ready when
A1 to A4 are answered in an ADR. Then the BA/PM writes A1 into criterion 7, adds a criterion for each refusal A2 to A4 rule, and re-checks.

## Routing ask to the Orchestrator
Queue an Architect/Design subtask on A1 to A4 (e.g. cap-024-arch), then a BA/PM fold and re-check. CAP-025 and CAP-026 stay behind CAP-024.
