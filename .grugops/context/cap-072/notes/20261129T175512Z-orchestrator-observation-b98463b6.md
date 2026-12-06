---
id: 20261129T175512Z-orchestrator-observation-b98463b6
kind: observation
by: orchestrator
at: 2026-11-29T17:55:12.548Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - 855bce4
supersedes: 
seal: sha256:6f254b09603f17a0884cf966820b0ef9e08f8b5abc865f416f82ed2e47164ce5
---

CAP-072 M4 round, Orchestrator clean-room re-check, 2026-11-29. Head 855bce4. The branch is b12c8e9, then the merge with CAP-012 at 105f7f0 (b5b1f18, tree c4281743 as planned), then 6c91658 (the round-trip and the readInstruction refusal), then 855bce4 (the line is built once and passed to appendEntry). Engineer notes: 37ea6a51 and fa001add.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2299/2299 passed, 0 failed, 0 skipped. Coverage: statements 97.72%, branches 93.93%, functions 100%, lines 98.42%. check-licences ok. skip-integrity: no findings.
Existing test files changed against 58227f0: config.test.ts and codes.test.ts, both CAP-012's declared edits that arrived through the merge, and version.test.ts, the T6 declared change. Nothing else.
Moved In Development -> In Review. Delta QE subtask cap-072-qe2, then a Security re-check of F-1/M4.
