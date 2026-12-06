---
id: 20261129T172845Z-orchestrator-observation-a584ccb0
kind: observation
by: orchestrator
at: 2026-11-29T17:28:45.498Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - 923115c
supersedes: 
seal: sha256:babd3f3f3caf7a87cf9799674b3c18e814c2491387effb8bc34928e98ef0f801
---

CAP-063 fix round, Orchestrator clean-room re-check, 2026-11-29. Head 923115c is one commit (R1 and R2) on c855cf7. It changes only test/build/src-layout.test.ts, in 3 hunks. Engineer note: 20261129T172727Z-software-engineer-decision-90711088.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2099/2099 passed (2085 + 14), 0 failed, 0 skipped. Coverage: statements 97.74%, branches 94%, functions 100%, lines 98.3%. check-licences ok. skip-integrity: no findings.
Code read: moduleSpecifiers keeps preProcessFile's list and adds string literals from the syntax tree that the scan missed, keyed by start position: import/export declarations, import = require, import type, import() and require(). It is used in place of the old for header only.
For QE to probe: the tree adds `literal.text`, which is the DECODED value, while preProcessFile reports the raw text. gf-arch30 says escapes are "refused, never decoded". Suppose a specifier is hidden from the scan (after a regex literal, or in an export-star-as) and written with an escape, such as `export * as f from "node:fs"`. The tree then yields "node:fs", which passes tier (a), where the raw text would be refused by the character rule. Check whether that holds, and whether the supplement should use the raw source text (getText without the quotes) instead.
Moved In Development -> In Review. QE re-check subtask cap-063-qe2.
