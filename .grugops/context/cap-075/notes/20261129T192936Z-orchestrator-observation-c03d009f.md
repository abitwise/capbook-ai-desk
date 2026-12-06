---
id: 20261129T192936Z-orchestrator-observation-c03d009f
kind: observation
by: orchestrator
at: 2026-11-29T19:29:36.399Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - 3cbbcb9
supersedes: 
seal: sha256:3f76a03edb8c333159e807957114e54b80249b1b8dd4682c9cb15d30625e5e7f
---

CAP-075 Orchestrator clean-room re-check, 2026-11-29. Head 3cbbcb9 on a5ee32c: 3f6dce6 the failing tests, acecd74 the declared yaml.test.ts tightening (line 84 only), 3cbbcb9 the fix in yaml.ts. Engineer note: f3fc88ed.
Code read: parseBook gets a third visit pass after the surrogate pass. The first Alias node returns `YAML aliases (*name) are not allowed` with its line. The try/catch for "too many aliases" is removed. There is no seam, option or export.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2458/2458 passed, 0 failed, 0 skipped. Coverage: statements 98.26%, branches 94.76%, functions 100%, lines 98.67%. check-licences ok. skip-integrity: no findings.
The only existing test file changed is test/core/model/yaml.test.ts, the declared tightening at line 84 (it asserts more, not less). The owner's acknowledgement goes into the owner report.
Moved In Development -> In Review. QE subtask cap-075-qe, then Security.
