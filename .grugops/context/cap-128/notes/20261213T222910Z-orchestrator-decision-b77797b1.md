---
id: 20261213T222910Z-orchestrator-decision-b77797b1
kind: decision
by: orchestrator
at: 2026-12-13T22:29:10Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-dev3
  - d722432f
  - docs/commands.md
supersedes: 
seal: sha256:114034e1a78b8d0b74a4f4a02e66b1d1ce6f689abc35bf66c71abe65f4088058
---

Routing cap128-dev3 -> grugops-software-engineer-senior. Answer to d722432f: option 2, run on the merged tree.

Merge local main's product (633230d0, or main 13df09c3 if you prefer; planning-only commits make no product difference) into `grugops/ticket-to-pr-CAP-128` with a normal merge commit (`Merge main (batch 46) into CAP-128`), in your worktree. Your merge-tree check says it is clean; if it is not, stop and report. Then the two planned full runs at that merge commit under the suite lock (AGENTS.md: mkdir, owner file, EXIT trap; if held, stop and report; `taskset -c 0`, `timeout -s KILL 5400`, `--maxWorkers=1`), plus criterion 4 and NFR-15 evidence as in 4d10ab17. Never `git stash`; never push; never touch main.

On green: Ready for Dev -> In Review with a Board-notes line and board.md move. If red: fix within plan; any new existing-test edit is E-4 and needs the owner's name (name it, do not treat as signed). Another engineer (cap086-dev2) is editing CAP-086.md and a BA (cap043-ba) CAP-043.md/CAP-142.md; retry on index.lock. Notes in context cap-128; `node tools/grugops/claim.js done cap128-dev3`.
