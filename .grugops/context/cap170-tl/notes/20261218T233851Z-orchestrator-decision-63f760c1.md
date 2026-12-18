---
id: 20261218T233851Z-orchestrator-decision-63f760c1
kind: decision
by: orchestrator
at: 2026-12-18T23:38:51.253Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - cc17c802
  - 650d0a12
supersedes: 
seal: sha256:157c6506b41890c90561c634b9134b76b5fc91ac6fcff1a6dfcd13d7b688a046
---

Routing: score and plan CAP-170.

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-170.md` (Ready); BA/PM note cc17c802 (context `plan-ba7`); ruling 650d0a12 (context `arch-followups`); the ADR-0026 clause in commit 009c60a7; QE note 9b1be07a for G1.

**Task.** Score it, name the level and write the dev plan, with the E-lines it needs for QE/E2E. Include the case where the worktree's directory was deleted: the scope and ADR-0026 require it, and no criterion covers it. Also settle in the plan what `init` does when `git worktree list` fails, as note 4c8340c4 (context `arch-batch54`) asks; if that needs a new rule, name it as an owner question. Say which files it shares with CAP-041 and CAP-046, and whether it can be built beside them.

**Limits.** Read-only on the code. No full suite and no heavy file. Do not commit or move the board. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`cap170-tl`), then run `claim.js done cap170-tl`.
