---
id: 20261129T200737Z-orchestrator-observation-25dec1df
kind: observation
by: orchestrator
at: 2026-11-29T20:07:37.236Z
verified_by: 
confidence: high
refs:
  - CAP-074
  - 133f71d
supersedes: 
seal: sha256:9e39101c115d2791ab67c7a907214d1cbdc064db116674836ffd50b2d86d9684
---

CAP-074 Orchestrator clean-room re-check, 2026-11-29. Head 133f71d on 46df4f9: d0f6177 the failing tests plus the declared codes.test.ts edit, 133f71d the fix. Engineer note: 889b6800.
Code read: store.ts compares the built bytes with the imported VERSION_FILE_MAX_BYTES right after serializeVersion, before the self-parse and any write. The message and hint interpolate the constant and match the ADR-0026 gf-arch39 row.
Criterion 6, re-run by the Orchestrator with the git grep the engineer's guard blocked: `git grep -nE '16777216|16 \* 1024 \* 1024|0x1000000' 133f71d -- src`, minus read.ts, matches nothing.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2679/2679 passed, 0 failed, 0 skipped. Coverage: statements 98.26%, branches 94.84%, functions 100%, lines 98.66%. check-licences ok. skip-integrity: no findings.
Note for QE: the red commit d0f6177 did not typecheck (an origin spread). The fix commit corrected it and says so. Red-first evidence is by test run, not by the typecheck.
Moved In Development -> In Review. QE subtask cap-074-qe.
