---
id: 20261127T214131Z-orchestrator-decision-9be33608
kind: decision
by: orchestrator
at: 2026-11-27T21:41:31.773Z
verified_by: 
confidence: high
refs:
  - EPIC-001
supersedes: 
seal: sha256:8a29aa6ff71070ebc9d552ed0db91af41d79169517d6014e45a4ef3f174f74df
---

Subtask gf-tickets — Workflow 00 step 6 / Workflow 03 (epic-to-tickets) for EPIC-001 (M0), BA/PM.

Read first: this folder (owner decision: ticket prefix CAP), contexts `gf-product`, `gf-map`, `gf-arch`, `gf-analysis`; `memory-bank/plans/epics/EPIC-001.md`, FEAT-001…FEAT-008 (now carrying `## Behavior` sections), ADR-0001…0008, `memory-bank/plans/nfr-catalog.md`, `memory-bank/greenfield-plan.md` (proposed M0 slices, riskiest first), and the Definition of Ready `agent-factory/checklists/definition-of-ready.md`.

Scope:
1. Resolve the SA-Q1 contradiction on the product side (refused import vs `unknowns.yaml` write; options in gf-analysis note 20261127T214014Z-system-analyst-observation-fae98990). Choose, update FEAT-003 acceptance accordingly, and publish a `decision` note. The Architect amends ADR-0006/0007 to match in a later subtask; do not edit ADRs.
2. Answer the System Analyst's BA/PM-owned open questions (gf-analysis note 20261127T214014Z-system-analyst-observation-9846657d) where the design decides them; list the ones only the owner can decide in one `observation` note, worded as plain questions. Do not invent owner answers.
3. Cut EPIC-001 into tickets `memory-bank/plans/tickets/CAP-001.md`… following the board/ticket contract (`column:` and `status:` fields). Riskiest first: the toolchain scaffold and the harness spike lead. Each ticket: problem, scope/out-of-scope, Given/When/Then acceptance with observable outcomes, dependencies, NFR ids touched with targets, test notes, size (XS/S/M/L — no XL; split it), priority. Move a ticket to Ready only when every Definition of Ready check holds; a ticket that depends on an unresolved question (including Architect gaps SA-Q27 instruments.yaml writer and SA-Q28 status block kinds, being resolved in parallel subtask gf-arch2) stays in Backlog with the blocker in its body.
4. Put each ticket row on `memory-bank/plans/board.md` under its column (respect the Ready WIP 8), replacing the `_Updated:` line in place.
5. Create the thin stub `memory-bank/plans/initial-plan.md` that points at `memory-bank/greenfield-plan.md` (Workflow 00 step 2).

Refs discipline: publish one note per ticket (or a few grouped notes) whose refs are the CAP id plus its EPIC, FEAT, ADR and NFR ids; requirement refs as `req:FR-nn`. Never use other ID-shaped refs (no `O-n`, `WF-nn`, `SA-Qn`): the trace renderer turns every `XX-n` ref into a ticket trace file, and notes cannot be removed.
Commit: none — the Orchestrator commits the wave.
