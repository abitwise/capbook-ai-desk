---
id: 20261129T000249Z-tech-lead-decision-e33d17b5
kind: decision
by: tech-lead
at: 2026-11-29T00:02:49.901Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-015
  - CAP-007
  - 20261129T000235Z-tech-lead-decision-6bcd448b
  - memory-bank/plans/tickets/CAP-008.md
supersedes: 
seal: sha256:056f4ae0f0dd74d14e4c9a37240b415aa78ed3f93ca07364d16181c138bdf5bb
---

Tech Lead, subtask gf-tl6, 2026-11-29. Index note: CAP-008 (`doctor`) is planned. The full plan is note 20261129T000235Z-tech-lead-decision-6bcd448b in context cap-008, and the short form is in the ticket's "## Tech Lead plan" section.
- Result: dispatchable, no split. Level senior, adapter grugops-software-engineer-senior. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2).
- Order:
  - CAP-008 goes before CAP-015. It builds src/core/book/read.ts (T1) to the CAP-015 T1 contract, and CAP-015 reuses it, so there is one book-file opener.
  - T1 can start now, on main. T2 to T8 wait for CAP-007 on main.
- FIFO ledger: after CAP-007 H1, the shared gate would give NOT_A_BOOK for a FIFO ledger and for both halves of criterion 14.
  - doctor uses ADR-0026's existence form of the book check through a new optional CommandSpec field, `diagnoses`. So a FIFO ledger gives exactly 1 CHAIN_BROKEN with no line, and criterion 14 stands.
  - Reading R1 asks the Architect to confirm.
- Split: BA/PM's git-half fallback is not taken. It stays available at Workflow 04 step 15. No new ticket.
- Follow-up 2: config.ts moves to the book read in CAP-008; readLedger moves in CAP-009.
- ACTIONS:
  - Architect: readings R1 (ADR-0026) and R2 (ADR-0005 install.json fields, binds CAP-041). Low, non-blocking.
  - Security/NFR: note the doctor book check at the CAP-007 R1 re-check.
  - Tech Lead: at the CAP-015 re-plan, its T1 comes from CAP-008.
- Board not edited. No commit.
