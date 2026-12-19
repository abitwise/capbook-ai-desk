---
id: 20261219T134031Z-orchestrator-decision-bc349f9f
kind: decision
by: orchestrator
at: 2026-12-19T13:40:31.532Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - CAP-051
supersedes: 
seal: sha256:77bbbdf369156bb1a15c7dae4ffcad36e4e7a070762d39d8c94e5d2562bf8429
---

Routing: merge CAP-051 into CAP-028, so that batch 57 merges clean.

**When.** Only after cap028-qe and cap028-sec are done. Their notes give the head to start from: the QE head on `grugops/qe-CAP-028` (worktree /tmp/capdesk-cap028-qe, run `npm ci` if `node_modules` is gone).

**Task.** On that branch, merge 87dd693e (CAP-051, reviewed). One conflict is known: the `FLAG_NOT_APPLICABLE` row of `docs/commands.md`. CAP-051 removes the cause for `instruments set`, and CAP-028 adds `context`, so the cell reads: every command (`--as-of` where not taken); `policy set`, `positions import`, `artifact submit`, `context` (`--subject`), which is the row as it stood at bbe714ab. Check in the code that `instruments set` can no longer give this code. With the same commit or the next one, fix the open wording points of that page: the `FILE_MODIFIED` row names the three gated applies (7dd2d27e), the broken-ledger sentence and the `KIT_INVALID` row (1fe0c0a3). Change nothing else by hand. If anything else conflicts or a test must change, stop and name it. Then run lint, typecheck, build and the light files that the docs page or the merged code reaches.

**Limits.** Commit on that branch only; no push, no board move. If a gate runs, keep off core 0 and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap028-merge2/`), write only there and delete only that; write nothing else under /tmp.

**Hand-back.** One short note in this context (`cap028-merge2`), written from the main checkout, with the full head hash, each changed docs line before and after, and the test counts. Then run `claim.js done cap028-merge2` there.
