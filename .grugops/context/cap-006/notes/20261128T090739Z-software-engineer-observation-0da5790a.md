---
id: 20261128T090739Z-software-engineer-observation-0da5790a
kind: observation
by: software-engineer
at: 2026-11-28T09:07:39.190Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - NFR-10
  - test/cli/contract.test.ts
  - .grugops/test-skips.md
supersedes: 
seal: sha256:4f5abc8e3fb3710ceabb12e6f16eee470360f5f335b3473f81e146be2f7532c7
---

CAP-006 Workflow 05 gate, fix round (subtask cap-006-r2), run once from clean (`rm -rf node_modules dist coverage`) on the final head 3bbff40 of grugops/ticket-to-pr-CAP-006 (base 16a2b42). 2026-11-28, Node v26.12.1, Linux. No gate stamp on this host; results recorded here.

| Check | Command | Result |
|---|---|---|
| host check | (main checkout) node tools/grugops/host-protection.js | exit 1: branch main `unprotected`; prod environment UNKNOWN - verify by design. The git host does not enforce review before merge; a human confirms host protection. |
| install | npm ci | exit 0, 144 packages, 0 vulnerabilities |
| lint | npm run lint | exit 0, no eslint-disable added |
| typecheck | npm run typecheck | exit 0 |
| unit | npm test (vitest run --coverage) | exit 0; 27 files, 604 tests passed, 0 failed, 0 skipped. Statements 97.4%, branches 94.24%, functions 100%, lines 98.29% (threshold 80). src/cli/main.ts lines 98.94%; uncovered 142 (parseFailure fallback) and 514 (CLI-core throw catch), both defensive and uncovered before this round. |
| build | npm run build | exit 0 |
| licences | node scripts/check-licences.mjs | exit 0, "check-licences: ok (package-lock.json)" |
| prettier | npx prettier --check on the 19 CAP-006 files | exit 0 |
| uat-spec-integrity | not applicable | no *.uat.spec.ts in the repo |
| e2e | child-process lane inside npm test: contract.test.ts 10 tests 2.06 s, contract-qe.test.ts 9 tests 1.19 s | passed |
| test-integrity | (main checkout) node tools/grugops/skip-integrity.js /home/olger/projects/public/capbook-ai-desk/.grugops/test-skips.md --skip-count 0 | exit 0, "No findings." N=0 measured with `vitest run --reporter=json`: numTotalTests 604, numPassedTests 604, numPendingTests 0, numTodoTests 0. |
| trace-render / state-check | not run | the Orchestrator's step; this subtask edits no memory-bank files |

Test integrity: `git diff e5673be 3bbff40 -- test` (this round) deletes 1 line, the contract.test.ts spawn-count comment; 0 assertion lines. `git diff 16a2b42 3bbff40 -- test` deletes only the CAP-001 main.test.ts sync calls that the first round converted to awaited calls (QE accepted, cases kept) and the old fake-clock header comment. No test skipped, deleted or weakened; CAP-001 and CAP-005 tests untouched.

PR evidence (final head):
- `node dist/cli/index.js --version --json` -> `{"as_of":"2026-11-28","command":"version","data":{"version":"0.0.0"},"errors":[],"ok":true,"warnings":[]}`, exit 0.
- `node dist/cli/index.js frobnicate --json` -> one document with COMMAND_UNKNOWN, exit 2.

Self-fix attempts used: 0 of 2 (the first clean run was green too; the extra test 3bbff40 came from its coverage report, then the whole gate ran again from clean on 3bbff40).

Terminal result for the engineer's gate: all checks pass. No gate stamp on this host: no verdict stands behind this result. Next per the re-plan: QE re-review (G1, R2, R3, the rebase), then the full Security/NFR review checking S1 and S2.

Not checked: Node 24.11.0 floor and macOS (UNKNOWN - verify, CAP-004 matrix).
