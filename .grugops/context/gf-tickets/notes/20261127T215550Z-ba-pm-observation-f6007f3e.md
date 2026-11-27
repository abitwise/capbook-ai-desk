---
id: 20261127T215550Z-ba-pm-observation-f6007f3e
kind: observation
by: ba-pm
at: 2026-11-27T21:55:50.767Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - memory-bank/plans/board.md
  - memory-bank/plans/initial-plan.md
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/tickets
supersedes: 
seal: sha256:fd217da7f350a12a23898e6d5ddfc68c7ce567f47b8fdb3277a8f6edf3044c7b
---

gf-tickets artifacts written (Workflow 00 step 6, Workflow 03). Recorded as an observation because a scripted host refuses artifact-ref.

- memory-bank/plans/tickets/CAP-001.md to CAP-044.md. These are 44 tickets for EPIC-001, each with problem, scope, out of scope, Given/When/Then acceptance, dependencies, NFR targets, test notes, size, priority, readiness and trace. Frontmatter keys: id, title, status, column, size, priority, epic, feature. Toolchain tickets CAP-001 and CAP-004 carry no feature.
- memory-bank/plans/board.md: the 8 Ready rows (WIP 8/8) are CAP-001, CAP-002, CAP-003, CAP-005, CAP-006, CAP-007, CAP-008, CAP-010. The other 36 are in Backlog. The _Updated line was replaced in place.
- memory-bank/plans/features/FEAT-003.md: the scope, acceptance bullet 1, the behaviour-table row and the open items were revised for the SA-Q1 decision.
- memory-bank/plans/initial-plan.md: a new thin stub pointing at memory-bank/greenfield-plan.md (Workflow 00 step 2).

Order, riskiest first: the toolchain scaffold (CAP-001) and the harness spike (CAP-002) lead, then the block verbatim-copy spike (CAP-003), then the core write path (CAP-005 to CAP-008) and the policy (CAP-010).

Backlog falls into three groups:
(1) Fifteen tickets meet every Definition of Ready check and are held only by the Ready WIP limit: CAP-014, 015, 016, 021, 022, 023, 024, 026, 027, 028, 030, 031, 033, 034, 035. Move them up as Ready slots free, in id order.
(2) Tickets waiting on CAP-002's findings or on an unbuilt dependency: CAP-039, 040, 041.
(3) Tickets blocked by a named question:
- owner: CAP-004, 013, 020
- Architect, in gf-arch2: CAP-009, 011, 012, 017, 018, 025, 036
- Architect, not yet scoped: CAP-017, 032, 036, 037, 042
- transitively blocked: CAP-019, 029, 037, 038, 043, 044
Each ticket's ## Readiness section names its blocker.

Sizes: 22 S, 21 M, 1 L (CAP-007), 0 XL. No SPLIT_REQUIRED is outstanding. Priorities: 39 P1 (the MVP slice), 5 P2 off the exit path (CAP-018, 019, 025, 032, 044). There is no P0.

memory-bank/plans/metrics.md was not changed. Its Throughput metric counts tickets reaching Done, and none has.
