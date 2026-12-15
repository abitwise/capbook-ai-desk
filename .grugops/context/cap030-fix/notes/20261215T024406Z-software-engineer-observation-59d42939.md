---
id: 20261215T024406Z-software-engineer-observation-59d42939
kind: observation
by: software-engineer
at: 2026-12-15T02:44:06.959Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ff4d977c
  - test/core/codes.test.ts:438
supersedes: 
seal: sha256:a715ef51d9bdd996bd3277224ab7cb1cf5abea012c21491b1d1ff627e277b8c7
---

# Software engineer (cap030-fix): runs at ff4d977c

Every vitest run was one file, under taskset -c 0 with --maxWorkers=1 and no coverage. No suite lock was taken and the full suite was not run. Results:
- test/core/codes.test.ts 18/18 (was 17/18 at 130b89cd in the gate).
- Every other test file that references docs/commands.md (grep "commands.md" in test/) ran once, all green with 0 skipped: test/docs/privacy 5/5, core/model/escape-source 11/11, cli/cap097-docs 8/8, cap107-chain-hint 14/14, cap105-qe 30/30, cap086-hints 11/11, cap010-qe3 6/6, positions-import 63/63, approval-surrogate-qe 14/14, cap009-qe 11/11, cap105-hints 17/17, commit-check 6/6, cap116-docs 3/3, contract-qe 9/9, cap107-replace-refs 3/3, cap128-docs-qe 6/6.
- eslint test/core/codes.test.ts: 0. prettier --check: clean. npm run typecheck: 0. npm run build: 0.
- The earlier cap030-dev regression list did not include codes.test.ts. The 17 files above are the full set of tests that reference docs/commands.md.

Not checked: the full suite at ff4d977c (the Orchestrator re-gates). E-1..E-3 need the owner's signature before merge.
