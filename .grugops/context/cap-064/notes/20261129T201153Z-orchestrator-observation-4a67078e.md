---
id: 20261129T201153Z-orchestrator-observation-4a67078e
kind: observation
by: orchestrator
at: 2026-11-29T20:11:53.423Z
verified_by: 
confidence: high
refs:
  - CAP-064
  - 27d91b6
supersedes: 
seal: sha256:e783a8a49bd25bacd2873d427a627099e5562cccebe6a1173935ec374c3292d2
---

CAP-064 Orchestrator clean-room re-check, 2026-11-29. Head 27d91b6: 7 commits on 46df4f9. Engineer note: 49b0c6e0.
Code read:
- writer.ts: onLockedBook runs notABook(root) first.
- lock.ts: readLock goes through readBookFile(root, LOCK_FILE, 4096). Missing is undefined; any other fault is null, which is held, not stale, never broken or removed. takeLock and releaseLock handle null safely: a null judged lock is not stale, so the result is LOCKED, and a null lock on release is not unlinked.
No existing test edited.
Results in a fresh detached scratchpad worktree:
npm ci, lint, typecheck and build all ok. vitest with coverage: 2690/2690 passed, 0 failed, 0 skipped. Coverage: statements 98.32%, branches 94.86%, functions 100%, lines 98.73%. check-licences ok. skip-integrity: no findings.
Engineer deviation 1 is accepted: on Linux a piped stdin is a socket pair (ENXIO), so C5 gained a FIFO-held-open row that is red on unpatched code. The original row stays as a guard.
Criterion 8 (macOS U+0130) stays UNKNOWN - verify, queued for the owner.
CAP-064 stays in In Development: In Review is 3/3 (CAP-075, CAP-008 and CAP-074 with QE). It moves to In Review, QE cap-064-qe, when a slot frees.
