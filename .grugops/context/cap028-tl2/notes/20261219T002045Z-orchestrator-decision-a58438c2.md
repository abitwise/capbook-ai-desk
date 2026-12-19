---
id: 20261219T002045Z-orchestrator-decision-a58438c2
kind: decision
by: orchestrator
at: 2026-12-19T00:20:45.165Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 7d9f059c
  - 0277a432
supersedes: 
seal: sha256:7b943faa47b2562e904c24e9ec0a8b72d0272fa20c55c34c56752731be23b96a
---

Routing: amend the CAP-028 plan.

**Inputs.** Plan 7d9f059c (context `cap028-tl`); Architect note 0277a432 (context `arch-artid`), section 3: choice 1 is confirmed; **choice 2 is not**. The charter and preset come from the kit that the pack's `kit_version` names: the book's `.capdesk/kit/` copy when the install record names a version, otherwise the packaged kit. BA/PM note 6ef67c37 (context `m0-survey`): the plan's `FLAG_NOT_APPLICABLE` advice does not fit CAP-027 criterion 17; it fits CAP-173 and CAP-029.

**Task.** Publish an amendment that supersedes the parts that change: the source of the charter and preset with the hash check against the install record, the three tests, the hints, the score and size if they move, and the advice to later builders. Say which part of CAP-041 (182aa503) it now relies on. Keep the rest of the plan as it is.

**Limits.** Read-only on the code. **Run no tests until the batch 54 gate is over.** Do not commit, or edit tickets or the board.

**Hand-back.** One note in this context (`cap028-tl2`), then run `claim.js done cap028-tl2`.
