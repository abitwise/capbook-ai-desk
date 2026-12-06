---
id: 20261129T183626Z-orchestrator-observation-5401657a
kind: observation
by: orchestrator
at: 2026-11-29T18:36:26.596Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - f23b191
supersedes: 
seal: sha256:052da3d756561552edaca4351aa41f4b23da46d6b8b4d16cf55072528d3dc906
---

CAP-067 criterion 6 round, Orchestrator clean-room re-check, 2026-11-29. Head f23b191, one commit on 9389ded, changing read.ts (readListedFile; shared private readPath), versions.ts (one listing, the 200 cap and the count problem) and the new test/core/book/cap067-version-cap.test.ts. Engineer note: 42816a17.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2123/2123 passed, 0 failed, 0 skipped. Coverage: statements 98.04%, branches 94.54%, functions 100%, lines 98.51%. check-licences ok. skip-integrity: no findings. No existing test file changed.
For QE and Security: under a race, a socket swapped in between the listing and the open now gives "cannot be read (ENXIO)" instead of "not a regular file". The optional lstat before each open was skipped, citing the ADR-0004 residual.
Moved In Development -> In Review. Delta QE subtask cap-067-qe2, then the Security delta (cap-067-sec2).
