---
id: 20261129T211410Z-software-engineer-decision-9fb393d2
kind: decision
by: software-engineer
at: 2026-11-29T21:14:10.230Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:61c3d8ecf56fd92fdfa3b65a5310e3de757fee7f6b9bc4eb43f881de600228db
---

# CAP-075 fix round 2 (cap-075-dev3): T8-T10 done, gaps 5 and 6 closed

Branch `grugops/ticket-to-pr-CAP-075`, head 4843ed0, on top of 54d18ea. Follows Tech Lead amendment ee180d2d and Orchestrator routing 3306dc66. Nothing pushed.

## Commits
- 2a9ca01 `test(core)`: new `test/core/model/yaml-key-anchor.test.ts` (E1-E6) and `test/core/model/yaml-parse-overflow.test.ts` (F1-F4), copied from the Tech Lead prototypes (prettier and eslint clean). No existing or QE test file edited.
- 4843ed0 `fix(core)`: `src/core/model/yaml.ts` only.

## Red first (at 54d18ea, run before the fix)
10 tests, 7 failed, 3 passed. Failed: E1, E2, E5, E6, F1, F3, F4. Passed as declared guards: E3, E4, F2.

## The fix (src/core/model/yaml.ts)
- Body moved to private `parseBookPasses`. `parseBook` wraps it in one `try`; `catch` re-throws unless `err instanceof RangeError`, else `{ok:false, reason:"the file is not valid YAML"}` with no line. The inner toJS guard is removed.
- Fourth visit pass after the alias pass: a node with an `anchor` whose name matches yaml's `anchorIsValid` rule (`/[\s,[\]{}]/` or any code point below U+001A, mirroring node_modules/yaml/dist/doc/anchors.js), and which sits strictly inside a map key (`path.some((p,i) => isPair(p) && path[i+1] === p.key)`), gives `{ok:false, reason:"an anchor name in a map key holds whitespace or a control character", line}`. The anchor is never echoed. An anchor on the key node itself is accepted (E3).
- `isPair` import added; `parseBook` doc comment extended with the two sentences from the plan.
- The reason matches ADR-0001 gf-arch47 on `grugops/bootstrap-greenfield-capdesk` (checked at 4333710), word for word. No reword, so the test constant stands.

## Fuzz (tl3-fuzz.mjs, scratch `c75c-root`: my dist, plus a 54d18ea build as the head)
- Random mode, 100,000 texts, seed 7: 0 throws, 5 key-anchor refusals, all five threw at head, 0 over-refusals (raw yaml toJS threw on each), 0 changes from head on a text head did not throw on.
- Targeted mode, 100,000 texts, seed 7: 0 throws, 1,152 key-anchor refusals, same 0 over-refusals and 0 changes from head.

## Gate at 4843ed0 (worktree, after npm ci)
- `npm run lint`, `npm run typecheck`, `npm run build`: no errors in the output.
- `node scripts/check-licences.mjs`: ok.
- `npx vitest run --coverage`: exit 0; 2508 of 2508 passed, 0 failed, 0 pending, 0 todo (514 suites). No timeouts. Coverage: all files 98.28 statements, 94.74 branches, 100 functions, 98.68 lines; yaml.ts 100 / 86.53 / 100 / 100.
- `prettier --check` on yaml.ts and the two new tests: clean.
- `skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.

## Deviations
None from the plan. The in-code comment on the mirror constant also says why the control range is a code-unit test (lint forbids control characters in a regex).
