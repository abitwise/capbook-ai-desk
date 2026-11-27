---
id: 20261127T220635Z-orchestrator-decision-a2aca1cc
kind: decision
by: orchestrator
at: 2026-11-27T22:06:35.780Z
verified_by: 
confidence: high
refs:
  - EPIC-002
  - EPIC-007
  - CAP-001
  - CAP-010
supersedes: 
seal: sha256:b5a10f2e98416c72f6788b16b179919e6952beee69dbd858e59e35fe5906fb25
---

Subtask gf-plan2 — BA/PM follow-ups and the Ready exit.

Read first: contexts `owner-decisions`, `gf-tickets`, `gf-arch2`, and `gf-arch3` (running in parallel; read what it has published), the board, the Definition of Ready.

Scope:
1. Owner decision 3: add native Windows support (parity with the coding-agent CLIs' own Windows support) to the plan as a feature — likely under EPIC-007 — with acceptance outline and priority after macOS/Linux. New FEAT id continues the sequence.
2. Owner decision 15: give the interview-based setup path a feature under EPIC-002 (CAP-044 already sits there; link it).
3. Ready exit (you own it): move Ready tickets whose analysis and design are recorded as typed notes into `Ready for Dev` (WIP 6), riskiest first: CAP-001, CAP-002, CAP-003, CAP-005, CAP-006, CAP-007. Move CAP-001 only if ADR-0016 exists in `memory-bank/50-decisions/` and the ticket matches it; otherwise move the next candidate instead. Update each ticket's `column:`/`status:` fields to match.
4. Refill `Ready` (WIP 8) from Backlog by priority with tickets that meet every Definition of Ready check — CAP-010 first, per your gf-tickets note.
5. Replace the board's `_Updated:` line in place.

Out of scope: ADRs, NFR files (Architect, gf-arch3 running), FEAT `## Behavior` tables (System Analyst refresh comes later), code.
Refs discipline: only real CAP-, EPIC-, FEAT-, ADR-, NFR- ids and file paths; requirement refs as `req:FR-nn`.
Commit: none — the Orchestrator commits the wave.
