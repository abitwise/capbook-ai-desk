---
id: 20261213T222900Z-orchestrator-decision-99d13cd1
kind: decision
by: orchestrator
at: 2026-12-13T22:29:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-142
  - CAP-043
  - cap086-dev2
  - cap043-ba
  - 39721050
  - f31ae033
  - e45ad41d
supersedes: 
seal: sha256:277cb8fbc9006232529ecc9c20979c2c0a3381588f88eb45653f6b104e9976ff
---

Owner decisions in note 39721050 (owner-decisions). Routing:

1. cap086-dev2 -> grugops-software-engineer-senior. On `grugops/ticket-to-pr-CAP-086` (head cefeeb2b; your worktree /tmp/capdesk-cap086 or a fresh one), one docs-only commit in `docs/commands.md`:
   (a) L10: the `ledger adopt` "Accepted:" sentence reads `the rows above),, `; restore `the rows above), and ` as the base read (check `git show 0e3cab54:docs/commands.md`).
   (b) F-1: under `instruments set`, after the partial-upsert sentence, add exactly: "Replacing an entry may change its `currency`. Recorded closes keep the currency they were written in."
   No other change. Check: prettier/markdown lint if the repo has one for docs, and any test that reads docs/commands.md (grep test/ for `commands.md`) run single-file under `taskset -c 0`. No full-suite or heavy run (CAP-128 holds the suite lock). Then rebase-free: merge the new product head into `grugops/qe-CAP-086` (fast-forward is impossible; use a normal merge commit on the QE branch) so the UAT candidate = QE branch head. No `git stash`, no push, no main. Note in context cap-086 with both shas; Board-notes line on CAP-086 (it stays In UAT); `claim.js done cap086-dev2`. QE delta check follows as a separate task.

2. cap043-ba -> grugops-ba-pm. Owner O-142-2 yes: add CAP-142 to CAP-043's M0 exit list (Scope, the exit-path paragraph) with the reason (NFR-15 applies from M0; adopt is an M0 command; Architect 35047c8e), cite owner note 39721050, add a Board-notes line to CAP-043 and record O-142-2 answered in CAP-142. Planning files only; do not edit CAP-086.md or board.md columns (the engineer is editing CAP-086.md). No runs, no `git stash`, no push, no main. Note in context cap-086; `claim.js done cap043-ba`.

The ADR-0009 pointer (F-1) is routed to the Architect after these return.
