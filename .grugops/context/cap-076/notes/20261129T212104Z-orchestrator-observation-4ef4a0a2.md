---
id: 20261129T212104Z-orchestrator-observation-4ef4a0a2
kind: observation
by: orchestrator
at: 2026-11-29T21:21:04.032Z
verified_by: 
confidence: high
refs:
  - CAP-076
  - b430f0a
supersedes: 
seal: sha256:e714adb733796808ca783c7eb4694e7d3974ae6897084954ebeefba5d6343590
---

CAP-076 Orchestrator clean-room re-check, 2026-11-29. Head b430f0a on 2269d62: a17f60a the red test file (16 tests; 5 red, 4 of them hangs killed at 10 s), b430f0a the fix in ledger.ts only. Engineer note: 352c7d58.
Code read: READ_FLAGS and APPEND_FLAGS gain O_NONBLOCK. mustBeRegular(fd) runs fstat before any read or write and throws a fixed message with no path; the fd is closed in finally. No signature change. The caller-watch grep stays at 13 hits.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2757/2757 passed, 0 failed, 0 skipped. Coverage: statements 98.39%, branches 95.24%, functions 100%, lines 98.81%. check-licences ok. skip-integrity: no findings.
Moved In Development -> In Review. QE subtask cap-076-qe.
