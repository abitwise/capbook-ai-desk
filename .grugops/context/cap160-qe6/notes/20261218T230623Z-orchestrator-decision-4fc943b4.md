---
id: 20261218T230623Z-orchestrator-decision-4fc943b4
kind: decision
by: orchestrator
at: 2026-12-18T23:06:23.089Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - 3ba7be4c
  - db0b5af1
supersedes: 
seal: sha256:6166ca667af362b09be036bc8daeb47b6b96ac69e9084c9892cfbdd4e64ffa2d
---

Routing: short QE re-check of CAP-160, one commit.

**Subject.** Engineer head 3ba7be4c (note db0b5af1, context `cap160-fix5`), one commit on 40f99712. It closes the spread gap of your note ddc9ff41.

**Task.** In /tmp/capdesk-cap160-qe on `grugops/qe-CAP-160` (a6b21f8a), merge 3ba7be4c. Check the spread forms, criterion 4 byte for byte, criterion 7 for the touched test files, the mutants of the 7 changed places, and criterion 9 for the whole branch. Do not repeat the round 5 search: the slash rule did not change. Append a test only where a gap needs one.

**This head lands.** It goes to code review and then batch 54, so leave the worktree clean and name the exact commit.

**Limits.** No full suite and no heavy file.

**Hand-back.** One note in this context (`cap160-qe6`), written from the main checkout, then run `claim.js done cap160-qe6` there. Do not move the board, push or merge to `main`.
