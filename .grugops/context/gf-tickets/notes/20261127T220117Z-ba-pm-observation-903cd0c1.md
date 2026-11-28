---
id: 20261127T220117Z-ba-pm-observation-903cd0c1
kind: observation
by: ba-pm
at: 2026-11-27T22:01:17.876Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - memory-bank/plans/board.md
  - memory-bank/plans/initial-plan.md
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/tickets
supersedes: 20261127T215550Z-ba-pm-observation-f6007f3e
seal: sha256:fcda26747c79bc7fe5b8d88ce8cbe2f382fc9134dca492951b44964fc1626d87
---

Supersedes 20261127T215550Z-ba-pm-observation-f6007f3e. Revised after gf-arch2 published ADR-0009 to ADR-0015 while this subtask ran.

gf-tickets artifacts written (Workflow 00 step 6, Workflow 03). Recorded as an observation because a scripted host refuses artifact-ref.

- memory-bank/plans/tickets/CAP-001.md to CAP-048.md: 48 tickets for EPIC-001. Each has problem, scope, out of scope, Given/When/Then acceptance, dependencies, NFR targets, test notes, size, priority, readiness and trace. Frontmatter keys: id, title, status, column, size, priority, epic, feature. Toolchain tickets CAP-001 and CAP-004 carry no feature.
- After ADR-0009 to ADR-0015 landed, 23 tickets were revised and their notes superseded. Four tickets were added: CAP-045 (`prices set --correct`, ADR-0015), CAP-046 (the changes, stale and inbox blocks, ADR-0010), CAP-047 (required status-pack blocks and one as-of, ADR-0010) and CAP-048 (revisions after a Compliance FAIL, ADR-0013).
- memory-bank/plans/board.md: 8 Ready (WIP 8/8) and 40 Backlog. The _Updated line was replaced in place.
  - Ready: CAP-001, CAP-002, CAP-003, CAP-005, CAP-006, CAP-007, CAP-008, CAP-012.
  - CAP-012 (approval records, ADR-0012) took CAP-010's Ready slot, because ADR-0012 makes `policy set` a gated command and CAP-010 now depends on CAP-012.
- memory-bank/plans/features/FEAT-003.md: the scope, acceptance bullet 1, the behaviour-table row and the open items were revised for the SA-Q1 decision.
- memory-bank/plans/initial-plan.md: a new thin stub pointing at memory-bank/greenfield-plan.md (Workflow 00 step 2).
- The trace was rendered with tools/grugops/trace-render.js. state-check reports no findings.

Order, riskiest first: the toolchain scaffold (CAP-001) and the harness spike (CAP-002) lead, then the block verbatim-copy spike (CAP-003). The core write path follows (CAP-005 to CAP-008, CAP-012).

Backlog falls into four groups:
(1) DoR met, held only by the Ready WIP limit. Pull these in dependency order as slots free; CAP-010 comes first:
CAP-009, 010, 011, 014, 015, 016, 017, 018, 019, 021, 022, 023, 024, 025, 026, 027, 028, 029, 030, 031, 033, 034, 035, 036, 038, 045, 046, 047, 048.
(2) Waiting on CAP-002's harness findings: CAP-039, 040, 041.
(3) Blocked by a named question:
- owner: CAP-004 (CI host), CAP-013 (preset values), CAP-020 (cost basis after a partial sell)
- Architect: CAP-032 (mention rule), CAP-037 (Compliance on drafts, init/adapter order), CAP-042 (force-setting location)
(4) Transitively blocked: CAP-043 (the exit run, needs CAP-013, CAP-037, CAP-042) and CAP-044 (needs CAP-037).

Sizes: 25 S, 22 M, 1 L (CAP-007), 0 XL. No SPLIT_REQUIRED is outstanding. Priorities: 44 P1, plus 4 P2 off the exit path (CAP-018, 019, 032, 044). There is no P0.

memory-bank/plans/metrics.md was not changed. Its Throughput metric counts tickets reaching Done, and none has.
