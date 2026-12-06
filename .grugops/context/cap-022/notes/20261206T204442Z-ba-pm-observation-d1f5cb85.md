---
id: 20261206T204442Z-ba-pm-observation-d1f5cb85
kind: observation
by: ba-pm
at: 2026-12-06T20:44:42.568Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - CAP-128
  - ADR-0026
  - 20261206T203915Z-architect-design-decision-7e07b8a2
  - 20261206T203948Z-architect-design-observation-d0853fd4
supersedes: 
seal: sha256:8765f0c382215387dba0832ad8c438b33fb2a0975b56e67b51e8905ade77fbcc
---

BA/PM, subtask cap-022-ba4, 2026-12-06. CAP-022 trimmed under its byte budget, and one Board notes line added. Not touched: column, status, size, priority, the criteria, the scope, the owner decisions, the Tech Lead plan, the board and the ADRs. Nothing committed.

Byte budget
- memory-bank/plans/tickets/CAP-022.md went from 65068 to 61039 bytes against 65536, which leaves 4497 bytes for the Security/NFR and UAT notes.
- Superseded history was moved verbatim to the new file memory-bank/plans/archive/tickets/CAP-022-history.md (6238 bytes), under "Archived 2026-12-06 by BA/PM (cap-022-ba4; ticket byte budget)". Every removed line was checked to appear byte for byte in the archive. What moved:
  - Dependencies: the gf-plan91 (main df8f6f1) and gf-plan93 (2026-12-01) status lines. The cap-022 BA/PM status line of 2026-12-06 supersedes them.
  - Readiness: the gf-plan3 to gf-plan8 paragraph, the gf-plan91 re-check (not ready) and the gf-plan93 re-check (PASS). The cap-022 BA/PM DoR re-check of 2026-12-06 is the current verdict and stays.
  - Board notes: the two 2026-12-01 notes (gf-plan93, gf-plan91).
- Each section keeps a one-line "(cap-022-ba4)" pointer to the archive. The Readiness pointer names the owner answers the moved text records, so they stay in the live ticket: third decision set item 1A (criteria 10 and 11), second decision set item 5A (criterion 3) and SA-Q45 answered A (criterion 8).

Board notes line added (2026-12-06)
- The Architect (cap-022-arch2, note 20261206T203915Z-architect-design-decision-7e07b8a2) confirmed the policy set warning order as built at c0900a9. It is recorded in ADR-0026 gf-arch22 item 4. Apply: LOCK_BROKEN, EXCESS_LABELS_UNAVAILABLE, NO_CHANGE. Dry run: OUT_OF_BAND_PENDING, EXCESS_LABELS_UNAVAILABLE, NO_CHANGE. The warning stays on a NO_CHANGE set.
- Criterion 26 needs no change. BA/PM agrees with the Architect: the ADR and docs/commands.md:211 hold the contract, so no line is folded into the criterion.
- The line also points to follow-up CAP-128 for the repeated-id silent pick (note 20261206T203938Z-architect-design-observation-89d841d0).

state-check: `node tools/grugops/state-check.js .` exited 1 with no CAP-022 budget finding. Its three FINDINGs are trace-stale renders of traceability/CAP-017.md, CAP-022.md and FR-02.md, and they were present before this task published any note. This task's notes add to them. A fresh `node tools/grugops/trace-render.js .` clears them; the Orchestrator runs that render at commit, and this task did not run it.
