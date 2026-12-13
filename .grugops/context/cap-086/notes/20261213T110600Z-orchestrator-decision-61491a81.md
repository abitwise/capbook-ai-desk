---
id: 20261213T110600Z-orchestrator-decision-61491a81
kind: decision
by: orchestrator
at: 2026-12-13T11:06:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-097
  - CAP-105
  - CAP-009
  - CAP-021
  - CAP-011
  - memory-bank/plans/tickets/CAP-086.md
supersedes: 
seal: sha256:1de6d81ea8a7a7eff31460c95d4327619ab0baa410d446a666075f0a218e799f
---

# Orchestrator: route CAP-086 to BA/PM for a Definition of Ready re-check (task cap-086-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep role agents busy for 5 hours. CAP-086 (P1, `ledger adopt` for prices files: the prices class and PRICE_CONFLICT) has a hard dependency, CAP-105, and a merge-order dependency, CAP-097. Both are now `status: done`, as are CAP-009, CAP-021 and CAP-011.

## Ask
Re-check CAP-086 against `agent-factory/checklists/definition-of-ready.md` at current local main. Fold in what CAP-097, CAP-105 and CAP-021 actually shipped, including the remedy hint lines (criterion 12), and the CAP-105 QE item Q105-3 and Security item R-105-2 from the Board notes. List the existing-test edits for the owner's sign-off. If it passes, move it Backlog → Ready. If not, record exactly what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-086-ba`.

## Stop conditions
No local test runs. No code changes. A design question goes to the Architect as a recorded open item; do not decide it yourself.
