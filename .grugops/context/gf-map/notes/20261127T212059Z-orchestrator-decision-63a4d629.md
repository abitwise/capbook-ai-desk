---
id: 20261127T212059Z-orchestrator-decision-63a4d629
kind: decision
by: orchestrator
at: 2026-11-27T21:20:59.999Z
verified_by: 
confidence: high
refs:
  - 2026-11-27-capbook-ai-desk-design.md
  - WF-00
supersedes: 
seal: sha256:4bb89a1f52be1253062f41c84e58600f1c2080983e795504ce7cb2d1afcf732d
---

Subtask gf-map — Workflow 00 (bootstrap-greenfield) steps 1–2, Greenfield Mapper.

Source of the idea: `2026-11-27-capbook-ai-desk-design.md` at the repo root (owner-approved design; section 18 lists owner decisions, document calls, and items left to the builder).

Scope:
- Draft `memory-bank/greenfield-plan.md` (plan of record) from the design: repo structure (core library + thin `capdesk` CLI, markdown kit of desk roles/context packs, Claude Code + Antigravity CLI adapters, example synthetic book), stack choice, first architecture sketch, and the milestone path M0–M7 (design section 17).
- No `upstream` is configured, so no source owns `architecture`. `.grugops/factory.config.json#default_stack` (vue / fastify / postgresql / docker / kubernetes) does NOT fit this product: the design drops web UI, REST API, database and hosting (design sections 2, 18 calls 1–3: TypeScript on Node 22+, file-based book in git, no server). Record per stack item which source decides it (design doc vs default_stack) and why each default is overridden or kept.
- Fill `memory-bank/10-project-brief.md` and `memory-bank/30-architecture.md` (short, per their format comments).
- List builder-owned open items (design 18 "Left to the builder") that need an ADR from Architect/Design later — do not decide them yourself.

Out of scope: board, epics, features, tickets, `memory-bank/20-product.md` (BA/PM subtask gf-product runs in parallel and owns those), `AGENTS.md`, ADR files.
Commit: none — the Orchestrator commits the wave.
