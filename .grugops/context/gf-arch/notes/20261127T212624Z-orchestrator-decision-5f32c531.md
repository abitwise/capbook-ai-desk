---
id: 20261127T212624Z-orchestrator-decision-5f32c531
kind: decision
by: orchestrator
at: 2026-11-27T21:26:24.291Z
verified_by: 
confidence: high
refs:
  - memory-bank/greenfield-plan.md
  - WF-00
supersedes: 
seal: sha256:4c9c94e16438deaad5d09d6c785ca538c9a4a9967939aca7516160a2ff77ec9f
---

Subtask gf-arch — Workflow 00 steps 8–9, Architect/Design.

Inputs to read first: contexts `gf-map` and `gf-agentsmd` (`node tools/grugops/note.js read <folder>`), `memory-bank/greenfield-plan.md` (§8 open items O-1…O-15), `memory-bank/30-architecture.md`, root `AGENTS.md`, and the owner-approved design `2026-11-27-capbook-ai-desk-design.md` (§4 invariants, §9 book, §10 core, §11 gates, §12 harnesses, §14 NFR-01…NFR-11, §16 licence). The design wins on conflict; do not reopen owner decisions in design §18.

Scope — decide what M0 (walking skeleton, design §17) needs, as ADRs in `memory-bank/50-decisions/` (copy ADR-template.md), each also published as a `decision` note with its ADR id in refs:
- O-11 toolchain (package layout, runtime floor, test runner, lint/format, YAML, schema validation, CLI parsing, git integration). Licence-check every proposed dependency against design §16 (permissive only).
- O-12 determinism enforcement (no clock/env/random in computation; how it is checked).
- O-13 computed-block marker format and ledger entry format.
- O-14 where generated harness adapter output goes, kept clear of this repo's own grugops `.claude/`, `.agents/`, `AGENTS.md`, `CLAUDE.md`.
- O-1 only as far as M0 needs: book layout, policy schema, positions (manual + CSV), manual prices, manifests, exit codes — within design §9/§10 contracts.
- O-2 context-pack size budgets and fill order for the M0 roles.
- O-15 NFRs: seed one file per NFR under `memory-bank/plans/nfr/` from design NFR-01…NFR-11 plus any you judge needed, one index line each in `memory-bank/plans/nfr-catalog.md` per its format comment. State which `.grugops/factory.config.json` nfr/environments defaults fit a local CLI and which should change — PROPOSE only; do not edit `.grugops/factory.config.json` (owner dial; the Orchestrator asks the owner).
- O-3…O-10 belong to later milestones: record each as deferred to its milestone in one `decision` note; decide none now.
- Update `memory-bank/30-architecture.md` only to point at the new ADRs.

Ticket ids are CAP-nnn (context gf-tickets). No tickets exist yet: BA/PM (task gf-product, running in parallel) owns epics/features/board; do not touch those or `memory-bank/20-product.md`. Behavior/flow mapping belongs to the System Analyst later; keep to structure.
Admission: no gate stamp exists on this install; publish decisions as `decision`, judgements needing verification as `claim` with `confidence: UNKNOWN - verify`, file pointers as `observation`.
Commit: none — the Orchestrator commits the wave.
