---
id: 20261219T000035Z-orchestrator-decision-242f9f68
kind: decision
by: orchestrator
at: 2026-12-19T00:00:35.270Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 6b6c2aa7
  - 50d4e73f
supersedes: 
seal: sha256:404e2741990660252af9c55c685766fc6d4fcc8450e5cb15f011e9c4eed02164
---

Routing: score and plan CAP-028 (pack builder for Desk Lead and Strategist).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-028.md` (Ready); BA/PM note 50d4e73f (context `packs-ba`); Architect note 6b6c2aa7 (context `packs-arch`), section 1: the current digest and profile are the last ones stored, with the lookup design, fault handling, fixed lines and cases.

**Base.** Local `main`, with the pack engine of CAP-026 and CAP-166. CAP-172 (S166-3) merges first. CAP-041 (182aa503) and CAP-046 (6b2f7e4c) are expected on `main` before this is built: name each part the plan relies on and the collisions.

**Task.** Score it, name the level, confirm the size, and write the dev tasks, tests, E-lines for QE/E2E and a T1 estimate. Treat the one inferred part of 6b6c2aa7 (a digest that gets a later Compliance `FAIL` stays current) as a choice to confirm at review, and say what changes if it is wrong. Keep shared builder code in a shape the Portfolio Analyst builder can use.

**Stop line.** A change to a criterion or to an accepted ADR decision goes to the owner: draft it in your note only.

**Limits.** Read-only on the code. No full suite and no heavy file. Do not commit, or edit the ticket or the board. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`cap028-tl`), then run `claim.js done cap028-tl`.
