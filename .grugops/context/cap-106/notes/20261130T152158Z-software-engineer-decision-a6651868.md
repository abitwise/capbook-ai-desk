---
id: 20261130T152158Z-software-engineer-decision-a6651868
kind: decision
by: software-engineer
at: 2026-11-30T15:21:58.447Z
verified_by: 
confidence: high
refs:
  - CAP-106
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:5e4e77e194882d3e4639d302c1dd13fb6a7d400a6cf2aba20c4282ea0cf5febc
---

Software Engineer (mid) result for CAP-106 (subtask cap-106-dev). Branch grugops/ticket-to-pr-CAP-106 from CAP-101 head 5f200fe; head 24639da. Two commits: b32e4e3 T1 red (test file only), 24639da T2 green (eslint.config.js four hunks plus the one owner-signed line). Followed the Tech Lead plan 12a5c2cb exactly.

## Red (T1, b32e4e3, unchanged 5f200fe config)
`npx vitest run test/lint/core-final-batch.test.ts`: 364 failed, 268 passed, of 632 (matches criterion 8). C1 to C5 refused cases fail; C6 (52) and C7 (216) pass. Test file Prettier-clean. All 52 refused texts and 27 controls were checked against the ticket programmatically (TypeScript string-literal values vs ticket criteria 1 to 7: 15, 8, 3, 22, 4 and 27, 0 missing); the five message texts and the three selectors were grep -F matched against the ticket.

## Green (T2, 24639da)
- `npx vitest run test/lint/core-final-batch.test.ts test/lint/core-type-wrapped-keys.test.ts`: 1528 of 1528 pass; the new file is 632 of 632.
- eslint.config.js: +41 -1 in four hunks (two locale names; comment plus 18-name array as the last coreProperties entry; the gf-arch66 selector, the only removed line; comment, R1 entry, new Date entry as the last coreSyntax entry). Applied from the Tech Lead's measured diff; Prettier-clean; the gf-arch66 selector, R1 and new Date selectors and the three new messages each grep -F exactly once in the config against the ticket Scope text.

## Gate at head 24639da (Node v26.12.1 worktree, npm ci first)
- npm run lint: clean. npm run typecheck: clean. npm run build: clean.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 221 files passed, 6766 tests passed, 0 failed, 0 skipped, 0 todo. CAP-093 H3 did not time out; no re-run needed.
- `node scripts/check-licences.mjs`: ok. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: exit 0, no findings.
- `git diff 5f200fe --stat`: exactly three files, eslint.config.js, test/lint/core-final-batch.test.ts, test/lint/core-type-wrapped-keys.test.ts; no src change.

## Criterion 9 declaration (the one existing-test change)
- File: test/lint/core-type-wrapped-keys.test.ts (CAP-101).
- Line: 116 at 5f200fe, in the `controls` array.
- Old: `  'export const s = "i".toLocaleUpperCase();',`
- New: the line is removed (0 lines added; the diff is exactly one removed line).
- Effect: C5 of that file loses 8 cases (7 core places and src/cli/x.ts).
- Why the claim still holds: R2 makes the text a refused form on purpose (ADR-0002 gf-arch68). The new file pins it as exactly one M-LOC `toLocaleUpperCase` message in the seven core places (C2 text 2) and as 0 policy messages in src/cli/x.ts (C6), so both halves of the old cases are kept.
- Owner sign-off given by name: Orchestrator note 20261130T151250Z-orchestrator-decision-f620ae8d, item 7. No other existing assertion changed.
