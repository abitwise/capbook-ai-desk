---
id: 20261219T134750Z-orchestrator-decision-dfd96629
kind: decision
by: orchestrator
at: 2026-12-19T13:47:50.549Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - CAP-051
  - 2272b6ed
supersedes: 
seal: sha256:857c27e11af515c987a1ee9924f475758fdcf2e4ea5a345f30b25f50d54f54d8
---

Routing: agent code review of the last commits on CAP-028.

**Subject.** Branch `grugops/qe-CAP-028`, worktree /tmp/capdesk-cap028-qe, head aff5bf1e (aff5bf1e750672b8420cda48f6790f996d93bfed):
1. `git diff 5dba5379..0b6f7909`: the QE commit, one new test file (note 7881bebb).
2. b68843a5: the merge of CAP-051 87dd693e (note 2272b6ed, context `cap028-merge2`).
3. aff5bf1e: wording in `docs/commands.md`.

Earlier passes: CAP-028 code review 1fe0c0a3 and Security b17350c0 at 5dba5379; CAP-051 code review 7dd2d27e and 665e6130, Security c510817e.

**Task.** You did not write these. Confirm that (1) adds only tests, that they assert what their titles say, and that they hold no raw invisible character and no machine-dependent value; that (2) holds nothing beyond the two parents and the named row (`git show --remerge-diff b68843a5`); and that (3) is true of the code. State that the earlier passes of both tickets carry over to aff5bf1e, or say why not.

**Limits.** Read-only; light files. A full gate runs on core 0: use `taskset -c 2` and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap028-review2/`), write only there and delete only that; write nothing else under /tmp.

**Hand-back.** One short note in this context (`cap028-review2`), written from the main checkout. It opens `Review: pass` or `Review: changes` and carries a `Commit:` line with the full hash. Then run `claim.js done cap028-review2` there.
