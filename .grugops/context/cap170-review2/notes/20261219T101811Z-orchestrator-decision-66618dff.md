---
id: 20261219T101811Z-orchestrator-decision-66618dff
kind: decision
by: orchestrator
at: 2026-12-19T10:18:11.169Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - 7a25c766
  - 3e69d042
supersedes: 
seal: sha256:c9eb82c5706a06acdfb5759b42c1725c7e813d48bdc155237fb4514680c25216
---

Routing: agent code review of the QE commit on CAP-170.

**Subject.** `git diff dc2fb38f..6b382481` on `grugops/qe-CAP-170` (worktree /tmp/capdesk-cap170-qe), full hash 6b382481f3d9ff1ae90e0cd1fd816c5278809e60: 7 cases appended to `test/cli/cap170-init-worktree.test.ts`. The pass at dc2fb38f is note 7a25c766; QE is 3e69d042, corrected by 4ef30679.

**Task.** You did not write this. Confirm that only tests were added and no existing line changed, that they assert what their titles say, that they hold no raw invisible character (`test/build/invisible-chars.test.ts` passes), and that they do not depend on the machine, its git version or the order of worktrees. State that the earlier pass carries over to 6b382481, or say why not.

**Also rule on this.** QE found that a repository with a detached HEAD at a commit, no ref and a garbage line in `packed-refs` now gives exit 2 `INIT_TARGET_NOT_EMPTY`, where the ticket's "Out of scope" says exit 1. Say whether ADR-0026 decides it, and whether the code or the ticket text must change.

**Limits.** Read-only; light files with `taskset -c 2`. A gate runs on core 0: leave it and the suite lock alone.

**Hand-back.** One short note in this context (`cap170-review2`), written from the main checkout. It opens `Review: pass` or `Review: changes` and carries a `Commit:` line with the full hash. Then run `claim.js done cap170-review2` there.
