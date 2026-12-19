---
id: 20261219T000108Z-orchestrator-decision-44a99e11
kind: decision
by: orchestrator
at: 2026-12-19T00:01:08.597Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - 6b6c2aa7
  - ad3a459f
supersedes: 
seal: sha256:917a76effe2117b52ed766300eb5bfcdbc64d87507c3466823d2537ac401f1bc
---

Routing: score and plan CAP-172 (S166-3 line rule). It is XS and every pack builder waits for it, so keep the plan short.

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-172.md`; ADR-0032 decision 6 (commit 0288122a); Architect note 6b6c2aa7 (context `packs-arch`), section 2, with the character class and the docs sentence; BA/PM note ad3a459f (context `packs-ba2`), which measured the 8 existing tests.

**Task.** Score it, name the level, and write the plan: the code line, the docs sentence, the new tests, and the 8 E-lines with exact before and after for QE/E2E. Check that the base can be local `main`, and name collisions with CAP-041 (182aa503), CAP-046 (6b2f7e4c) and CAP-170 (dc2fb38f).

**Limits.** Read-only on the code. No full suite and no heavy file. Do not commit, or edit the ticket or the board.

**Hand-back.** One note in this context (`cap172-tl`), then run `claim.js done cap172-tl`.
