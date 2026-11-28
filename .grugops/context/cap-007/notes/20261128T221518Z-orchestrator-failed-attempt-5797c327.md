---
id: 20261128T221518Z-orchestrator-failed-attempt-5797c327
kind: failed-attempt
by: orchestrator
at: 2026-11-28T22:15:18.111Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - src/core/book/git.ts
  - src/core/book/paths.ts
  - src/core/book/lock.ts
supersedes: 
seal: sha256:2683178717ae6e56d216af11e82011ca0846ef2f820f3e4314b01f4112f3563b
---

Cause: gate

CAP-007 QE/E2E review (subtask cap-007-qe) ended BLOCKED_NEEDS_FIX at engineer head 729369e (QE test commits 6c6d189, green, and 5941e89, four red gap tests, on top; branch head 5941e89). Three blocking gaps; repro, cause and files are in QE verdict 20261128T221424Z-qe-e2e-observation-1490b1b5 (read it there; not restated):
- Gap 1: criterion 7 fails for a delete whose commit failed; auto-commit stays jammed (src/core/book/git.ts recordable()).
- Gap 2: the path rules check spelling only, so a symlink inside the book reaches .git or .capdesk (src/core/book/paths.ts; NFR-14).
- Gap 3: breaking a stale lock races and can fork the hash chain (src/core/book/lock.ts takeLock).
Non-blocking gaps 4-11 are listed there; gaps 2, 3 and 8 are also flagged for Security/NFR. Gate on 5941e89: lint, typecheck, build, licences exit 0; vitest 995 tests, 991 passed, 4 failed (exactly the red gap tests); skips 0. The plan's three PR records were not run: the QE worktree guard refused the git-config-isolated init run; a human runs them once.
The engineer's self-fix budget was not used, because QE raised this after the engineer's gate run (0 of 2 used).
First block on CAP-007. No step 15 move yet. The engineer is senior (plan 20261128T213939Z-tech-lead-decision-0ac65d46).
Board: CAP-007 In Review -> Blocked; the Tech Lead clears it (Workflow 04 step 15). Gate-failure stop: checkpoints.exhaust_self_fix_budget is absent, so the default block holds and the owner confirms the Tech Lead's move before any engineer is re-dispatched.
