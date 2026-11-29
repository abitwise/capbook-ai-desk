---
id: 20261129T205114Z-orchestrator-observation-1a194276
kind: observation
by: orchestrator
at: 2026-11-29T20:51:14.218Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - eab746e
supersedes: 
seal: sha256:ed59e10ff291c0b25e7d72a6a4e86d72437723d59c777e365be55bc91173bc58
---

CAP-008 Orchestrator clean-room re-check of fix round 1, 2026-11-29. Head eab746e on 34d46ae: 448af4a failing tests plus the declared helper edit, 1837304 gap 1 plus the declared doctor-seam edit, a9d3758 gap 2, eab746e gap 4. Engineer note: 2388a0d2.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2628/2628 passed, 0 failed, 0 skipped. Coverage: statements 97.98%, branches 94%, functions 100%, lines 98.59%. check-licences ok. skip-integrity: no findings.
Measurements reported by the engineer: 48 MiB LF ledger gives exit 2, one CHAIN_BROKEN at line 1, in 569 ms; QE's 100,001-entry ledger takes 30.8 s at 226 MiB RSS.
For QE:
- the 36 MiB guard test has a 150 s child timeout (deviation 1) and takes 54-108 s under load. Rule on whether it belongs in the default suite.
- QE's earlier file is byte-unchanged.
Moved In Development -> In Review. QE re-check cap-008-qe2.
