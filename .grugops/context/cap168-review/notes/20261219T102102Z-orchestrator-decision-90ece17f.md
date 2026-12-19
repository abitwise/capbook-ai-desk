---
id: 20261219T102102Z-orchestrator-decision-90ece17f
kind: decision
by: orchestrator
at: 2026-12-19T10:21:02.146Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - 89ecb5c0
supersedes: 
seal: sha256:218a706be6a298122af5b91f60b2997cc72bd53dd7d49bc3fcc1202b6f52350a
---

Routing: agent code review of CAP-168.

**Subject.** a71d5ab4 (worktree /tmp/capdesk-cap168) against c8f50b0f. Engineer note 89ecb5c0 (context `cap168-dev`), plan ad053cdd (`cap168-tl`). T4 and criterion 8 are left out on purpose: the owner has not answered.

**Task.** You did not write this change. Review against `agent-factory/checklists/pr-review-checklist.md`. This is the first code that removes ledger bytes: check every caller of `appendEntry` and `writeChangeSet`, `init` included, for whether the cut can run without the lock or touch bytes that are not from this call. Check that `create` in `lock.ts` can never unlink another process's lock. Rule on the two deviations.

**Limits.** Read-only. Light files; if a gate runs, keep off core 0 and leave the suite lock alone. /tmp has a user quota of about 12 GB: keep scratch small and remove your own.

**Hand-back.** One note in this context (`cap168-review`), written from the main checkout, opening `Review: pass` or `Review: changes`, with a `Commit:` line and the full hash. Then run `claim.js done cap168-review` there. Do not move the board, push or merge.
