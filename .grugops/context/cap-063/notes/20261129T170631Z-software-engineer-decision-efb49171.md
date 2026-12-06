---
id: 20261129T170631Z-software-engineer-decision-efb49171
kind: decision
by: software-engineer
at: 2026-11-29T17:06:31.281Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - ADR-0002
supersedes: 
seal: sha256:fb536596e30a4e9a236250c66adfcbae97ec873ba6754f5a9d6465f39697f550
---

Software Engineer (mid) implementation of CAP-063, subtask cap-063-dev. Plan: Tech Lead note 20261129T170140Z-tech-lead-decision-68bc923b, tasks T1 to T6. Branch `grugops/ticket-to-pr-CAP-063`, head ea866ed3ee6bddf79f71192fff3fd76c7d1c1b4a, branched from local main 28face5 (integration batch 6). Not pushed, not merged.

## Commits (28face5..HEAD)
- 7a0bcd8 feat(lint): ban the WebSocket, navigator and crypto globals in src/core (T1 and T2; base sha in body)
- 1931f11 test(build): declared CAP-063 change: node:fs/promises moves to a src/core/book file in the criterion 18 case (T4, alone, plan message with base 28face5)
- 059e4cc test(build): planned CAP-063 checker edit: per-tier node: lists and the gf-arch30 character rule (T3; says it changes no existing case)
- ea866ed test(build): CAP-063 checker cases (T5, 33 appended cases)

Commit order is T1+T2, T4, T3, T5 (not T3 before T4): T4 first keeps every commit green, because the old checker accepts node:fs/promises in a book file and the new checker refuses it in model.

## Files
- eslint.config.js: 3 entries appended to `coreGlobals` (WebSocket, navigator, crypto), each message holds `ADR-0002 rule 2, gf-arch26`. Nothing else.
- test/lint/core-globals.test.ts (new): 18 cases, harness copied from core-imports-allow.test.ts (`disableTypeChecked`), `result?.messages ?? []`.
- test/build/src-layout.test.ts: T3 constants and `ok` expression, T4 one case, T5 appended describes.

## Criteria against tests
- 1 (WebSocket, 3 tiers + cli): core-globals.test.ts "WebSocket global" 3 + 1 cases.
- 2 (navigator, 2 snippets x 3 tiers + 2 cli): "navigator global" 6 + 2.
- 3 (crypto global 3 + 1 cli; createHash clean in book and model): "crypto global" 3 + 1 + 2.
- 4 (6 built-ins in book): src-layout "node: built-ins per tier" 6 cases, each toEqual one line.
- 5 (8 refused in model/context/artifacts + cli passes): 8 + 1 cases.
- 6 (9 accepted: 7 in book, 2 in model; real run 0): 7 + 2 cases; the existing real-run case passes unedited over `git ls-files src`.
- 7 (gate; existing cases unedited except criterion 18): the T4 case, full gate below.
- 8 (6 N1 forms, one line each, plus hash.js control): "plain specifier characters" 6 + 1. TAB, LF and CR written as `\\t`, `\\n`, `\\r` in the virtual source, run-time character in the expected line.
- 9 (node:crypto?x in book and model, one line): "one line per specifier" 2 cases.
Red first: T2 gave 12 failed, 6 passed before T1. T5 gave 22 failed (14 + 6 + 2), 11 passed (accept and control cases) before T3. After T3, 103 of 103.

## Test integrity proof (checkpoints.test_integrity: block)
- Base counts (28face5, before any edit, `npx vitest run --reporter=json`): total 1878, numPendingTests 0, numTodoTests 0, failed 0.
- Branch: total 1929, pending 0, todo 0, failed 0. 1929 = 1878 + 18 + 33. Base test names minus branch names: 0 (compared file path plus full name, JSON to JSON). No skip added.
- `git diff --name-status 28face5...HEAD`: `M eslint.config.js`, `M test/build/src-layout.test.ts`, `A test/lint/core-globals.test.ts` (exactly the T6.1 set; every other existing test file is byte-unchanged).
- `git diff --stat`: eslint.config.js 14 +; src-layout.test.ts 174 lines (168 +, 6 -); core-globals.test.ts 98 +. Total 280 insertions, 6 deletions.
- Hunks of `git diff -U0 28face5...HEAD -- test/build/src-layout.test.ts`, all inside the three allowed places:
  - `@@ -21,0 +22,15 @@` T3 constants above checkSrc (add only)
  - `@@ -45 +60,6 @@` and `@@ -51,3 +71,6 @@` T3 `ok` expression, inside checkSrc (base l.21-58)
  - `@@ -278 +300,0 @@` T4, removes base l.278 only (`import e from "node:fs/promises";`)
  - `@@ -283 +305,8 @@` T4, replaces base l.283 with the read and the two-file assertion (a one-line comment citing CAP-063 and gf-arch27 is among the added lines)
  - `@@ -362,0 +392,133 @@` T5, add only, after base l.362
- `git diff -U0 28face5...HEAD -- eslint.config.js`: no `-` line; `+` lines are the three entries only (Prettier needed no rewrap).
- B1, B2, B3 and CAP-056 comments untouched; the lint deny lists are byte-unchanged; the failure push line is byte-unchanged.

## Gate (worktree, Node v26.12.1, Linux)
1. npm ci: ok.
2. npm run lint: exit 0, no `--ignore-pattern` needed (the `.claude/` ignore from CAP-059 is on this base). Prettier --check on the 3 changed files: ok.
3. npm run typecheck: exit 0.
4. npm run build: exit 0.
5. `npx vitest run --coverage`: exit 0, 80 files, 1929 passed, 0 failed, 0 skipped. Coverage: statements 97.74, branches 94, functions 100, lines 98.3. The contract-qe-r2 timeout test passed; no re-run needed.
6. node scripts/check-licences.mjs: ok.
7. skip-integrity.js .grugops/test-skips.md --skip-count 0: exit 0, no findings.
8. trace-render.js . exit 0 and state-check.js . exit 0, no findings. Note: trace-render rewrote memory-bank/plans/traceability/CAP-007.md in the worktree; I reverted it with `git checkout --`, so nothing of it is committed.

## Deviations from the plan
- Commit order (T4 before T3), as above. No code deviation.
- The plan says the 15 existing test/lint files hold 553 tests; measured on 28face5 the test/lint folder holds 547 (before) and 565 (after, 547 + 18). Not material: no existing lint case changed and all pass.
- A git-less test case prints `fatal: not a git repository` in the log during the full run; it is in the base too and passes.

Not checked: Node 24.11.0 and macOS (UNKNOWN - verify, as in the ticket); Acceptance/BDD and E2E (no runner). Security/NFR still needs to re-run the N1 battery against this branch (Tech Lead plan, "Security/NFR review: required").
