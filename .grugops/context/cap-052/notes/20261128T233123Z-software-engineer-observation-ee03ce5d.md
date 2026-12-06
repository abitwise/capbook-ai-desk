---
id: 20261128T233123Z-software-engineer-observation-ee03ce5d
kind: observation
by: software-engineer
at: 2026-11-28T23:31:23.138Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - eslint.config.js
  - scripts/check-licences.mjs
  - test/lint/core-routes.test.ts
  - test/scripts/check-licences-version.test.ts
  - test/build/src-layout.test.ts
  - grugops/ticket-to-pr-CAP-052
  - NFR-01
  - NFR-08
supersedes: 
seal: sha256:9dfa8416affd646e498ba280b815b0f7c138f0fbcd89a2b35a154f09baed2699
---

CAP-052 engineer result (subtask cap-052-dev), branch grugops/ticket-to-pr-CAP-052, cut from main 1c360d5. Head d99de58. Three commits on the branch, after 1c360d5:
- 75823d6 feat(lint): L1 to L4 in eslint.config.js, with test/lint/core-routes.test.ts (T1, T2, T3).
- b9cd4b7 fix(licences): A7, with test/scripts/check-licences-version.test.ts (T4).
- d99de58 fix(build): B1 and B2 in the checkSrc checker, with the appended describe in test/build/src-layout.test.ts (T5).

Files (5, as planned; no src/ change, no package.json or lockfile change, no dependency): eslint.config.js, scripts/check-licences.mjs, test/build/src-layout.test.ts, test/lint/core-routes.test.ts (new), test/scripts/check-licences-version.test.ts (new).

Red first: core-routes.test.ts was 45 failed of 85 on main's config (the 40 passing were the cli and book negative cases). check-licences-version: the string "3" case red, the number 4 control green. src-layout: 10 of the 11 refused specifiers red at base; `zod\v4` already refused by the old bare regex, so it is a regression pin, as the plan said. All green after the change.

## Criteria and evidence (test file > describe)
- c1 node:module and module, model and book: core-routes > "criterion 1" (4 cases), no-restricted-imports with gf-arch14.
- c2 import() in book, context, model: "criterion 2" (3), no-restricted-syntax with gf-arch14.
- c3 require in book: "criterion 3", no-restricted-globals.
- c4 process.getBuiltinModule in book: "criterion 4", no-restricted-properties.
- c5 process global: "criterion 5": model, artifacts (and context) give no-restricted-globals; book gives none.
- c6 five clock snippets in book: "criterion 6" (5), each a no-restricted-globals or no-restricted-properties finding tagged gf-arch14.
- c7 eval and new Function in model and cli: "criterion 7" (4), no-eval and no-new-func.
- c8 cli scoping: "criterion 8" (all L1 to L3 snippets, both Temporal snippets, and the c12 to c15 snippets as src/cli/x.ts), no finding from the four no-restricted-* rules (not zero messages: `require` keeps @typescript-eslint/no-require-imports).
- c9 lockfileVersion: check-licences-version > A7: the string "3" gives exit 1 and `lockfileVersion "3", need 2 or 3`; the number 4 gives `lockfileVersion 4` without quotes. Existing check-licences tests pass unedited.
- c10 clean tree: npm run lint, typecheck, npm test, build all exit 0; test/lint holds one new file and 0 edited files (`git diff main -- test/lint` is the new file only).
- c11 Temporal: "criterion 11": 4 cases give no-restricted-globals tagged gf-arch13; cli gives none (2).
- c12 eight module imports: "criterion 12": 16 flagged (book, model), 8 allowed as cli.
- c13 module global: "criterion 13": book flagged, cli none.
- c14 process.binding and process.dlopen: "criterion 14": book flagged (2), cli none (2).
- c15 crypto.getRandomValues: "criterion 15": book flagged, cli none.
- c16 backslash specifiers: src-layout > "import boundary: backslashes and yaml/zod subpaths (CAP-052 B1, B2)": 4 cases, each asserts the exact failure `src/core/model/x.ts: import-boundary rule: <run-time specifier>`. The virtual source is String.raw with two backslashes per run-time backslash; the expected value is String.raw with one, so the test proves the backslash reached the checker.
- c17 seven bare specifiers in src/core/book/x.ts: 7 cases, exact failure each.
- c18 eight accepted specifiers in model: 1 case, result []. The 39 existing cases and the 4 QE-era cases pass unedited (the diff removes only the old `ok` expression in checkSrc). The existing real-run case over git ls-files src passes (0 failures).

## Changes
- eslint.config.js: coreGlobals gained require, module, performance, Temporal; coreProperties gained process.getBuiltinModule, binding, dlopen, hrtime, uptime and crypto.getRandomValues (own gf-arch14 message); coreSyntax gained ImportExpression; coreImportsBase gained module, http2, inspector, vm, worker_threads with bare twins; tier() gained a `globals` parameter, and tiers (b) and (c) pass dataOnlyGlobals (all of coreGlobals plus process); L4 block `{ files: ["src/**"], rules: { no-eval, no-new-func } }` is the last argument of defineConfig. The global ignores object and its two comment lines are untouched (the diff has no change on them), so CAP-059 merges in either order.
- scripts/check-licences.mjs: `${JSON.stringify(version)}`; prettier wrapped the line.
- checkSrc: `fileName.includes("\\")` fails first (B1); the bare branch regex is the plan's `/^(?:node:.+|(?:yaml|zod)(?:\/(?!\.\.?(?:\/|$))[^/]+)*)$/` (B2).

## The eight Architect additions (gf-arch14) for the Security/NFR confirmation, with test names
1. node:http2 and http2: core-routes > "criterion 12" (book, model flagged; cli allowed).
2. node:inspector and inspector: "criterion 12".
3. node:vm and vm: "criterion 12".
4. node:worker_threads and worker_threads: "criterion 12".
5. the module global: "criterion 13".
6. process.binding: "criterion 14".
7. process.dlopen: "criterion 14".
8. crypto.getRandomValues: "criterion 15".

## Gate (as run, in this worktree)
- npm run lint: exit 0 (no out-of-memory in this worktree, so no ignore-pattern fallback was needed).
- npm run typecheck: exit 0.
- npm test: 51 files, 1163 passed, 0 failed, coverage report printed, exit 0.
- npm run build: exit 0.
- vitest JSON: 1163 total, 1163 passed, 0 failed, 0 pending, 0 todo, so skip count 0.
- node scripts/check-licences.mjs: ok, exit 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- git diff main -- package.json package-lock.json: empty. No invisible character in the changed files (3 hits exist in test/core/positions, files this ticket does not touch; they are CAP-058's).

## Deviations
- c5 test also covers src/core/context (the plan named model and artifacts); same tier list as artifacts.
- c18 accepted cases are one `it` over a single file, as the plan allowed.
- Added a short comment above the checker's `ok` expression; no other change to existing cases.

Not checked: Node 24.11.0 floor has process.getBuiltinModule, binding and dlopen is still UNKNOWN - verify (a ban on a missing property costs nothing). The CAP-007 branch was not re-linted by me; the Tech Lead measured it clean against the prototype. Rebase against CAP-059 (shares eslint.config.js, different hunk) was not exercised.
