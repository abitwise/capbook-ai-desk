---
id: 20261127T223806Z-orchestrator-decision-935ed724
kind: decision
by: orchestrator
at: 2026-11-27T22:38:06.695Z
verified_by: 
confidence: high
refs:
  - CAP-006
supersedes: 
seal: sha256:8fbdb089ec0c4a594a6a931cd9892b3912e5c1cd1597472d06462ba988d95ab2
---

Subtask cap-006-plan — Workflow 04 step 2, Tech Lead, for CAP-006 (CLI contract skeleton with flags, JSON envelope and exit codes).

The Orchestrator confirmed CAP-006 against the Definition of Ready (Ready for Dev; analysis in gf-analysis/gf-analysis2/gf-analysis3, design in gf-arch…gf-arch6). It owns `docs/commands.md` and the code-registry test (gf-plan3).
Read: `memory-bank/plans/tickets/CAP-006.md`, ADR-0007 and every ADR that adds error codes (ADR-0009…ADR-0026, especially ADR-0026's full code list), contexts `gf-plan3`, `gf-arch6`, `cap-001`, `cap-005`.
Base: CAP-001 (branch `grugops/ticket-to-pr-CAP-001`, 73fc22e) is done but unmerged; CAP-005 is in development on `grugops/ticket-to-pr-CAP-005` (branched from CAP-001). CAP-006 depends on CAP-005's canonical JSON — plan the branch base accordingly (from the CAP-005 branch once it is committed) and say so.
Scope: dev tasks, rubric scores, level and adapter, a `decision` note (refs CAP-006 plus ADR/NFR ids), and a short `## Tech Lead plan` section in the ticket body. Ticket stays in Ready for Dev.
Refs discipline: only real CAP-, ADR-, NFR-, FEAT-, EPIC- ids and file paths. Commit: none.
