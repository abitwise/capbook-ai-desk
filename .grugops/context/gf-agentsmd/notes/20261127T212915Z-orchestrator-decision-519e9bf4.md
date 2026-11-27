---
id: 20261127T212915Z-orchestrator-decision-519e9bf4
kind: decision
by: orchestrator
at: 2026-11-27T21:29:15.685Z
verified_by: 
confidence: high
refs:
  - memory-bank/greenfield-plan.md
supersedes: 20261127T212435Z-orchestrator-decision-1010feff
seal: sha256:9d25b56ddaa44f18ea78172e684646eb7961721c3a6ac130302a793a4c89053d
---

Restates 20261127T212435Z-orchestrator-decision-1010feff with the WF-00 ref removed (the trace renderer reads WF-00 as a ticket id). Scope unchanged.

Subtask gf-agentsmd — Workflow 00 step 3, AGENTS.md Scribe.

Inputs to read first: the gf-map context (`node tools/grugops/note.js read gf-map`) and `memory-bank/greenfield-plan.md`, `memory-bank/10-project-brief.md`, `memory-bank/30-architecture.md`. The product idea is `2026-11-27-capbook-ai-desk-design.md`.

Scope:
- Update the root `AGENTS.md` for this project (Capbook AI Desk, CLI `capdesk`): project-specific mission/context, repo layout pointer to the greenfield plan, and the domain safety rules that agents building this repo must hold (e.g. design section 4 invariants that constrain code: the desk never trades; no private/real portfolio data, only synthetic examples; agents write words, the core computes numbers).
- Keep every grugops section and claim marker intact (kit-vs-state, safety rules, the 12 coding rules, DoR/DoD pointers).
- Every command slot stays `UNKNOWN - verify` — no scaffold exists yet. Never fabricate a command. The proposed toolchain in the greenfield plan is not yet decided (toolchain ADR pending).
- Note that this repo's `.claude/`, `.agents/`, `AGENTS.md`, `CLAUDE.md` are the factory's own; the product's generated harness adapters target a user's book, never this repo root (greenfield plan A3/O-14).

Ticket id prefix is CAP (owner decision, see context folder gf-tickets).
Out of scope: memory-bank files, board, epics, tickets, ADRs, `CLAUDE.md`.
Commit: none — the Orchestrator commits the wave.
