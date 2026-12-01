---
id: 20261201T064106Z-software-engineer-decision-e46cb96f
kind: decision
by: software-engineer
at: 2026-12-01T06:41:06.573Z
verified_by: 
confidence: high
refs:
  - CAP-111
  - CAP-107
  - ADR-0004
supersedes: 
seal: sha256:439d75fd83d1781736f23cf79834070f4408c8c529610a7f86978deb1bd59555
---

Software Engineer (mid), CAP-111, subtask cap-111-dev, 2026-12-01. DONE, path A. Branch `grugops/ticket-to-pr-CAP-111`, base 7b4d95b (local main = origin/main), head 049dce2. Not pushed, not merged.

## Commits
- 35c62e5 test(CAP-111): T1-T3 red on the base. One new top-level describe appended at the end of `test/cli/cap107-chain-hint.test.ts` (37 lines added, 0 deleted). Lines are found by prefix.
- 049dce2 docs(CAP-111): Text R-A, sentence W, and the line 253 value. The message names O-1 and owner note 20261130T221015Z-orchestrator-decision-ed14462a.

## Red then green
- Red on 7b4d95b (after `npm run build`): `vitest run test/cli/cap107-chain-hint.test.ts` gave 3 failed (T1, T2, T3), 11 passed (B6 included).
- Green at 049dce2: the same file plus `cap107-replace-refs`, `cap097-docs`, `commit-check` and `escape-source` gave 5 files, 42 passed, 0 failed.

## Checks
- D1: exactly one line starts with ``- **After `CHAIN_BROKEN` ``, and it equals Text R-A byte for byte (scratch node comparison).
- D2: line W occurs once; it holds `so an ignore rule never keeps one out.` + a space + sentence W + ` A failed commit is`; removing the space and sentence W gives the base line byte for byte.
- D3: `git diff --numstat 7b4d95b -- docs` is `2 2 docs/commands.md` only.
- D4: `src/`, `scripts/`, `.github/`, `package.json` and `vitest.config.ts` diff is empty (0 bytes). `cap097-docs` has 0 edited lines and passes.
- E1: `git diff --numstat 7b4d95b` for test files shows `38 1 test/cli/cap107-chain-hint.test.ts` and no other test file. The one deleted line is line 253, old ``expect(text).toContain(`git show HEAD:${LEDGER}`);``, new ``expect(text).toContain(`git --no-replace-objects show HEAD:${LEDGER}`);``. This is O-1, signed in ed14462a. The hunk is `@@ -253 +253,38 @@`.
- E3: B6 lines 246 to 252, `cap107-replace-refs` A4, `cap097-docs`, `commit-check` and `escape-source` pass with 0 lines edited. Docs lines are ASCII.
- Files changed: `docs/commands.md` and `test/cli/cap107-chain-hint.test.ts` only.

## Gate at head 049dce2 (CAP-099 form, suite lock held, released by an EXIT trap)
- `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, `node scripts/check-licences.mjs`: all clean (licences: ok).
- Gate-form vitest run with coverage and skip-guard reporter: exit 0, 256 files, 7702 tests passed, 0 failed, 0 pending, 0 todo. N = 0. No guard line in the log.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: exit 0, "No findings."
- `npm test` alone: exit 0, 256 files, 7702 passed. Coverage: statements 98.26%, branches 94.74%, functions 99.48%, lines 98.78%.

## Deviations and notes
- The ticket writes the bullet prefix as ``- **After `CHAIN_BROKEN`**``. The real line is ``- **After `CHAIN_BROKEN`:** ...``, so a literal match on `` `** `` finds 0 lines. The new tests use the prefix ``- **After `CHAIN_BROKEN` `` (the same as B6). The ticket's wording is off by the `:`; no effect on D1 to D4.
- When this lands with CAP-010 (which also edits `docs/commands.md` in disjoint hunks), whoever merges second re-runs D1 to D3. Before merge the PR and the ticket should name the owner's O-1 sign-off (ed14462a).

Not checked: the bullet's git commands are not run by any test (by design, Test notes); the `git --no-replace-objects checkout` form was not executed on a book with a replace ref in this ticket.
