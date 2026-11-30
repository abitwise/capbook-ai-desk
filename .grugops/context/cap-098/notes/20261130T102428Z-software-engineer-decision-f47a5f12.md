---
id: 20261130T102428Z-software-engineer-decision-f47a5f12
kind: decision
by: software-engineer
at: 2026-11-30T10:24:28.862Z
verified_by: 
confidence: high
refs:
  - CAP-098
supersedes: 
seal: sha256:ba465b80c03a72a35039f8a5326d12b80601653853baa873ba0029ad91035a9d
---

CAP-098 engineer note (subtask cap-098-dev, mid). Branch grugops/ticket-to-pr-CAP-098, head 20e3b89, stacked on grugops/ticket-to-pr-CAP-096 399d398 (merges after it). Never pushed, never on main.

## Commits
- a643922 T1 red, test only: test/lint/core-type-wrapped-builtins.test.ts (135 cases; harness copied from core-alias-routes.test.ts; tag R1 = "ADR-0002 rule 1, gf-arch62"; texts byte-exact from the ticket).
- 20e3b89 T2 green, eslint.config.js only: one coreSyntax entry after the gf-arch60 import-equals entry, selector verbatim from the ticket, ADR-0002 suggested message, plus a one-line comment above it. `git diff --numstat 399d398 -- eslint.config.js` = 7 added, 0 deleted (6 entry lines + 1 comment line).

## Red (T1, unchanged 399d398 config)
- `npx vitest run test/lint/core-type-wrapped-builtins.test.ts`: 80 failed, 55 passed (135). The 80 are all criterion 1 (20 texts x 4 paths); the 55 are C2 20 + C3 32 + C4 3.
- Pin red-check (scratch copy of the test file with overrideConfig `[disableTypeChecked, { rules: { "@typescript-eslint/no-require-imports": "off" } }]`, run on the committed config, file deleted afterwards, never committed): the 3 criterion 4 cases fail (3 failed / 132 skipped by `-t "criterion 4"`).

## Green (T2)
- New file: 135 of 135. `npx vitest run test/lint test/build`: 34 files, 1827 of 1827 (1692 + 135), as the TL planned.

## Gate (T3)
- `npm ci` ok; `npm run lint` exit 0; `npm run typecheck` exit 0; `npm run build` exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 209 files, 4577 of 4577 passed, 0 skipped, 0 todo; no load timeout occurred, so no single-file re-run was needed.
- `node scripts/check-licences.mjs` ok; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 (No findings).
- `npx prettier --check eslint.config.js test/lint/core-type-wrapped-builtins.test.ts`: clean.
- `git diff --stat 399d398...HEAD`: exactly eslint.config.js (7 +) and test/lint/core-type-wrapped-builtins.test.ts (152 +). `git diff 399d398 -- src`: empty. No existing test changed.
- Type-aware `npx eslint src eslint.config.js` with the branch config, in detached scratch worktrees (node_modules symlinked, bounded with timeout 300 and --max-old-space-size=4096): grugops/ticket-to-pr-CAP-093 at 702e4d8: exit 0, 36 files (31 in src/core), 0 messages. CAP-010 dddab88: exit 0, 35 files (30 in src/core), 0 messages. Both scratch worktrees removed.

## Not done / notes
- Node 24.11.0 floor and macOS not checked (CI matrix).
- Merge order unchanged: CAP-096 first, then rebase CAP-098 onto main; re-run T3 if CAP-096 is amended.
