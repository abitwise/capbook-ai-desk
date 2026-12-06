---
id: 20261129T232343Z-orchestrator-observation-8e7c7dff
kind: observation
by: orchestrator
at: 2026-11-29T23:23:43.860Z
verified_by: 
confidence: high
refs:
  - CAP-062
  - 5dd92e1
supersedes: 
seal: sha256:3ae60c285ad204b4fbff21139088ee4144b257f44ff8e2843a61b147cee7c53a
---

CAP-062 Orchestrator clean-room re-check of the integration head, 2026-11-29. Head 5dd92e1 = 3ed6a6a merged with main 9614e79 (conflicts in commands.ts, book.test.ts and codes.test.ts resolved and declared; 56 codes). Engineer notes: 56d126b0 and 84a410d2.
Results in a fresh detached scratchpad worktree: npm ci, lint (NODE_OPTIONS 4096), typecheck and build all ok. check-licences ok. skip-integrity: no findings. Coverage: statements 98.16%, branches 94.60%, functions 100%, lines 98.74%. git merge-tree against local main d9339e0 (batch 13): clean.
vitest with coverage: 3063/3064. The one failure is test/core/book/cap076-qe.test.ts "a directory in place ... no fd leaks": fdsAfter 22 vs fdsBefore 21. That test is CAP-076's QE fd-count check, which counts /proc/self/fd across the whole vitest worker. Re-run alone 3 times on the same tree: 21/21 each time. It passed in batches 11-13 and in both engineer runs. CAP-062 does not touch ledger.ts. An fd opened by another async task in the shared worker under load fits; it is not a product leak. Third load-sensitive test this session, after config-bounds (5 s timeout) and approval-qe "exactly 1048576 bytes" (5 s timeout).
Decision: CAP-062 moves to In Review; QE cap-062-qe. BA/PM cuts an XS test-hardening ticket for the three load-sensitive tests (explicit timeouts; fd counts that compare only the fds the code under test opened, or that retry), with declared integrity edits.
