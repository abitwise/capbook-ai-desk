---
id: 20261128T215616Z-software-engineer-observation-8154e815
kind: observation
by: software-engineer
at: 2026-11-28T21:56:16.347Z
verified_by: 
confidence: high
refs:
  - CAP-056
  - eslint.config.js
  - test/build/src-layout.test.ts
  - test/lint/no-inline-config.test.ts
  - 20261128T215332Z-tech-lead-decision-fdaf97bb
supersedes: 
seal: sha256:4767976cada0a1060548444b2f19a8f80f08cde21709827d55c3a7c03b65921e
---

Software Engineer (mid), CAP-056, subtask cap-056-dev. Branch grugops/ticket-to-pr-CAP-056 from main 7b2a5d2. Plan: Tech Lead note 20261128T215332Z-tech-lead-decision-fdaf97bb (T1-T3). Built as planned; no deviation.

Commits (7b2a5d2..b9d91df):
- a723fe3 test(lint): src/core inline lint directives have no effect (T3, test first; 3 of 4 cases red before T2, the src/cli case green)
- faafda2 feat(lint): set noInlineConfig for src/core (T2; `{ files: ["src/core/**"], linterOptions: { noInlineConfig: true } }` after the TypeScript-only block, before the first tier())
- b9d91df test(build): src layout, file types and src/core import boundary (T1; checkSrc, C1-C5b as 18 vitest cases)
T1 is a pure new test with a checker inside it, so it has no red step against existing code; the cases were run against the real tree (0 failures).

git diff 7b2a5d2 --stat:
 eslint.config.js                   |   4 +
 test/build/src-layout.test.ts      | 150 +
 test/lint/no-inline-config.test.ts |  74 +
 3 files changed, 228 insertions(+)
No change to package.json, package-lock.json, src/, or any existing test. Nothing skipped.

Gate on final head b9d91df (worktree, npm ci run first), real output:
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test (coverage): 37 files, 884 tests passed, exit 0; coverage 98.56% stmts, 96.34% branch, 100% funcs, 98.75% lines
- npm run -s build: exit 0
- node scripts/check-licences.mjs: ok (package-lock.json)
- skip count 0 (grep of test/ finds no skip/todo/xit/skipIf); skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings."
- Criterion 7: npx vitest run test/lint, 8 files, 200 tests passed (196 existing unedited + 4 new).
Self-fix attempts used: 0.

Open items: none blocking. The tree walk is retroactive, so CAP-007 (an `import type` of Profile, CommandArgs or CommandSpec from src/cli in src/core/book) and CAP-055 (bare `util/types`, inline eslint directives in src/core) must pass it when they land second; see the Tech Lead merge-order rule. The ticket Dependencies line calling CAP-001 "in UAT" is stale (already flagged).
