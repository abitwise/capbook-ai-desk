---
id: 20261129T172727Z-software-engineer-decision-90711088
kind: decision
by: software-engineer
at: 2026-11-29T17:27:27.965Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - CAP-056
supersedes: 
seal: sha256:2efc87de9d8103efe9cdfe7da9354d6015e2c9a17e4db85a7c79ae97efcd7659
---

Implementation of the CAP-063 re-plan R1-R3 (subtask cap-063-dev2), answering tech-lead note 20261129T172438Z-tech-lead-decision-7db84827 and QE note 20261129T171722Z-qe-e2e-observation-f323385a (gap 1). Branch grugops/ticket-to-pr-CAP-063, base c855cf7.

Commit: 923115c "test(build): planned CAP-063 checker edit (QE gap 1; ADR-0002 rule 2 gf-arch15, gf-arch30): specifiers are also read from the syntax tree; changes no existing case". R1 and R2 are in one commit, so every commit is green. Head 923115c. One file: test/build/src-layout.test.ts.

Red first (R1 alone, against the c855cf7 checker): npx vitest run test/build/src-layout.test.ts gave 10 failed, 107 passed (117). The 10 failures: the 6 R1.1 namespace exports, the R1.2 proof file, and the 3 R1.4 regex cases. The 4 that passed are R1.3 (3 controls) and R1.5 (position key). This matches the plan (10/4).

R2: added moduleSpecifiers(file, text) between `const dataOnlyTier` and `function checkSrc`, as prototyped in the plan (preProcessFile result kept; tree adds the literals the scan missed, keyed by literal.getStart(tree) against the scan's pos; ImportDeclaration, ExportDeclaration, ExternalModuleReference, ImportTypeNode, import()/require() calls). Only the two-line `for` header in checkSrc was replaced with `for (const fileName of moduleSpecifiers(file, read(file))) {`. The comments, the `ok` expression and the failure push are byte-unchanged. The helper uses only `ts`, sits between `const coreBuiltins` and the first `return failures;\n}`, and does not contain that text. test/build/src-layout-qe.test.ts is unedited and passes (test/build plus test/lint: 23 files, 858 tests, all pass after R2).

Integrity proof (R3):
- git diff --name-status c855cf7..HEAD prints only `M test/build/src-layout.test.ts`.
- git diff -U0 c855cf7..HEAD has exactly 3 hunks: +44 lines between dataOnlyTier and checkSrc (@@ -36,0 +37,44), the 2-line for-header replaced by 1 line (@@ -54,2 +98), and +87 lines at EOF (@@ -524,0 +568,87). The only removed lines in the diff are the two header lines.
- Test count by vitest json: base c855cf7 2085 total, 0 skipped; head 2099 total, 0 skipped, 0 todo. Delta 14. Comparing test names (file plus full name): 0 base names missing at head, 14 added.
- The real-run case over src/core passes inside the suite (0 failures); the full-suite run shows 0 failed.

Gate on 923115c (node v26, other suites running on the machine; no timeout occurred, so no single-test re-run was needed):
- npm ci: ok.
- npm run lint: clean. prettier --check test/build/src-layout.test.ts: clean.
- npm run typecheck: exit 0. npm run build: exit 0.
- npx vitest run --coverage: 82 files, 2099 passed, 0 failed, coverage thresholds met (All files 97.74 stmts, 94 branches, 100 funcs, 98.3 lines).
- node scripts/check-licences.mjs: ok.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: No findings.
- trace-render and state-check from T6 were not run (not in this task's gate list).

Deviation: none. Scratch files in the session scratchpad with the c63b- prefix. The full suite was run once at the end (plus one baseline run at c855cf7 for the count). The end-to-end tsc and build run of the regex form (UNKNOWN in the plan) is left to QE.
