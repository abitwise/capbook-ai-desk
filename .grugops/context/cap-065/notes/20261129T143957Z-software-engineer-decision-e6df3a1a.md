---
id: 20261129T143957Z-software-engineer-decision-e6df3a1a
kind: decision
by: software-engineer
at: 2026-11-29T14:39:57.573Z
verified_by: 
confidence: high
refs:
  - CAP-065
supersedes: 
seal: sha256:2d31bd3cfd59d5248b8fb40042fda7e8b3f8f3a5b167f2516fbf0ebb5ee04b29
---

Software Engineer (mid), CAP-065, subtask cap-065-dev. Branch grugops/ticket-to-pr-CAP-065 from main 63dfea3, head f6088c5, worktree /home/olger/projects/public/capbook-ai-desk/.claude/worktrees/agent-adf9084bfce747b2d. Not pushed, not merged.

Commits (oldest first):
- 93995d9 test(cli): red tests, new test/cli/stderr-lines.test.ts (C1-C7, C9; 11 tests, 10 red on main code, C4 green by design).
- 2a27eef feat(cli): `  entry: ` in initCommand.refusalText (src/cli/commands.ts); stackLines() in src/cli/main.ts, stack written last, `  error: ` fallback line.
- 7887502 docs(cli): docs/commands.md lines 33, 45, 96 (ADR-0007 gf-arch33 item F wording for 33 and 45).
- 9cdb1de test(cli): the declared edits only (T4): escape.test.ts:130; init.test.ts:134; init-escape.test.ts:70; init-escape-qe5.test.ts:47, 48, 90 and the line 76 title.
- f6088c5 perf(cli): printable-ASCII fast path in stackLines.

Deviations from the plan (3):
1. escape.test.ts:130 is written `/\n {2}stack: {5}at /`, not the plan's `/\n  stack: {5}at /`. Same regex; lint's no-regex-spaces rejects two literal spaces (found by npm run lint, self-fix 1).
2. stackLines() skips escapeValue for a part of printable ASCII only (`/^[\x20-\x7e]*$/`). Output bytes are identical (the value escape returns such a part unchanged; backslash is not escaped). Reason: with the plan's code, test/cli/contract-qe-r2.test.ts "a valid result passes through rebuilt..." (fast-check, 5 s timeout) took 5.9 s in the full coverage run and timed out twice (4.2 s on main, 4.1 s with the fix; alone 0.67 s on main, 1.2 s plan code, 0.69 s with the fix). Cause: every stack character is now escaped twice (value escape plus the document pass). Self-fix 2. The test file is unchanged. Risk for a human: that test has about 1 s of headroom under full-suite coverage load on this machine, with or without CAP-065.
3. docs/commands.md line 33 holds the span `  stack: ` with two leading spaces, word for word from ADR-0007. `prettier --check docs/commands.md` flags it (prettier trims the span); prettier is not in the gate (no script, not in CI) and main's file was not checked either. Left as is.

Gate (Node 26.12.1, in the worktree): npm ci 0; npm run lint 0; npm run typecheck 0; npm run build 0; npx vitest run --coverage 74 files, 1758 tests passed, 0 failed, 0 skipped (All files 97.68 stmts, 93.92 branch, 100 funcs, 98.26 lines; threshold met); node scripts/check-licences.mjs ok; skip registry: N = 0, skip-integrity "No findings". `git diff --stat main -- src/core` empty. `git diff --stat main` = 8 files: docs/commands.md, src/cli/commands.ts, src/cli/main.ts, the 4 declared test files, new test/cli/stderr-lines.test.ts. No other existing test file changed.

Not checked: macOS ENOTDIR behaviour for C5/C6 (UNKNOWN - verify on the CI macOS leg); Node 24.11; a built-dist spawn run; the mutation check (revert T1 or T2 alone), left to QE.
