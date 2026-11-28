---
id: 20261127T212937Z-orchestrator-decision-9b77bdc0
kind: decision
by: orchestrator
at: 2026-11-27T21:29:37.350Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - memory-bank/greenfield-plan.md
supersedes: 
seal: sha256:def3a2298f0251a1dd35f1d92e09ddc3c307ab8aefd5e00f7055bd32cd39c10a
---

Subtask gf-analysis — Workflow 00 step 7, System Analyst.

Inputs to read first: contexts `gf-product`, `gf-map`, and `gf-arch` (the Architect is running in parallel; read whatever it has published, and re-read before you finish), `memory-bank/plans/epics/EPIC-001.md`, `memory-bank/plans/features/FEAT-001.md`…`FEAT-008.md`, `memory-bank/greenfield-plan.md`, and the owner-approved design `2026-11-27-capbook-ai-desk-design.md` (§4 invariants, §6 roles/context/dispatch, §8.1 reporting workflow, §9 book, §10 core, §11 gates, §12 harnesses). The design wins on conflict.

Scope — EPIC-001 (M0 walking skeleton) only, FEAT-001…FEAT-008:
- Map the system behavior M0 implies so its features can be cut into ready tickets: the `setup`, `update` and `status` flows end to end (owner ↔ Desk Lead ↔ specialist roles ↔ core CLI ↔ book), the core write path (ledger, edit-around detection, auto-commit), position versioning and scoped CSV import, manual prices, compute, context-pack build, `render`, `artifact submit`, `verify`, run manifests, exit codes, and forced role-load dispatch.
- For each flow: actors, preconditions, main path, failure/edge paths (e.g. missing price, edit made around the core, verify refusing an altered number, unknown symbol), and the observable result a test can check.
- Resolve or name the behavioral gaps BA/PM left open for M0 (see `gf-product` open-items note), e.g. whether JSON import (FR-02) is inside M0's exit. Where only the owner can decide, record it as an open question; do not invent the answer.
- Structural choices (formats, schemas, toolchain, budgets) belong to the Architect (gf-arch); reference its ADRs, do not decide them.

Publish flows and rules as `decision` / `observation` notes with FEAT ids and `req:FR-nn`/`req:NFR-nn` refs (never bare FR-nn — the trace renderer reads those as tickets). Do not use refs shaped like `XX-nn` unless they are real ticket, EPIC, FEAT, NFR or ADR ids. You may append a `## Behavior` section to FEAT-001…FEAT-008 files. Ticket ids are CAP-nnn but no tickets exist yet; do not mint any. Do not touch the board, epics' scope, ADRs, NFR files or AGENTS.md.
Commit: none — the Orchestrator commits the wave.
