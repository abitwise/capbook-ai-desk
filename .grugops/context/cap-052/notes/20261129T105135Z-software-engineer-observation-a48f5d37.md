---
id: 20261129T105135Z-software-engineer-observation-a48f5d37
kind: observation
by: software-engineer
at: 2026-11-29T10:51:35.325Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - eslint.config.js
  - test/lint/core-imports-allow.test.ts
  - test/build/src-layout.test.ts
supersedes: 
seal: sha256:570163424721ca9eb5e77e1024017b16b437e76ae67b7211ae6c92c5d9c1cbea
---

CAP-052 engineer round 2 (subtask cap-052-dev2, mid), tasks T7 to T10 of the Tech Lead re-plan 20261129T104549Z-tech-lead-decision-30bfe2f1. Branch grugops/ticket-to-pr-CAP-052, head 31c8bb1, on top of 0baa688 (no rebase, no amend). Nothing pushed, merged or deployed.

Commits (both end with the Co-Authored-By line):
- 3998116 feat(lint): allow-list node:process and node:crypto imports, ban node:perf_hooks in src/core (CAP-052 G1-G3): T7 + T8. New test/lint/core-imports-allow.test.ts, eslint.config.js.
- 31c8bb1 fix(build): src/core checker refuses % in any specifier (CAP-052 B3): T9. test/build/src-layout.test.ts.

Red first
- T7 on 0baa688's config: 52 cases, 31 red (positive), 21 green (negative regression pins). Matches the plan.
- T9 before the checker line: src-layout.test.ts 70 cases, 7 red (the 7 criterion 22 cases), 63 green (including the src/cli case, which passes before and after).
- After T8 and T9: all green.

Criteria, with evidence (test names are in the files named)
- 19 (G1): core-imports-allow.test.ts, describe "criterion 19": 8 refused cases in src/core/book (hrtime, uptime, getBuiltinModule, binding, dlopen named imports; namespace import; export-from; bare "process" twin), each asserts ruleId no-restricted-imports and the tag "ADR-0002 rule 2, gf-arch26"; the default import of node:process in book gives no no-restricted-imports (CAP-001 pin "src/core/book: allows node:process" also still green); the 8 cases in src/cli give none.
- 20 (G2): describe "criterion 20": 5 criterion snippets x book and model = 10 refused and tagged (getRandomValues, webcrypto, randomUUIDv7, default import, bare "crypto" twin); class-wide extras (namespace import, type import Hash) x book and model = 4 refused and tagged; createHash allowed in book and model (2); the 7 snippets in src/cli give none.
- 21 (G3): describe "criterion 21": 3 snippets x book, context, model = 9 refused and tagged; the 3 in src/cli give none.
- 22 (B3): src-layout.test.ts describe "import boundary: no % in a src/core specifier (CAP-052 B3, gf-arch26)": 7 cases each return exactly [`src/core/model/x.ts: import-boundary rule: <specifier>`]; the same first case in src/cli/x.ts returns []. Criterion 18's 8 accepted specifiers and the real run over git ls-files src stay green (0 failures).
- 10 (clean tree gate): lint, typecheck, test, build all exit 0 (below). Every test file under test/lint/ other than the new one is byte-unchanged.
- 18 (existing cases unedited): `git diff 0baa688..HEAD -- test/ | grep -E '^-[^-]'` prints exactly one line, the old `const ok = fileName.includes("\\")` line. Criterion 18's node:fs/promises case is unchanged.

Gate (worktree root, Node v26.12.1, Linux)
- npm ci: ok (no dependency change).
- npm run lint: exit 0 (plain `eslint .`; no .claude/ worktrees inside this worktree, so no ignore pattern was needed).
- npm run typecheck: exit 0. npm run build: exit 0.
- npm test (vitest run --coverage): 53 files, 1279 tests passed, exit 0.
- vitest JSON skip count: numPendingTests 0 + numTodoTests 0 = 0 (numPassedTests 1279, numFailedTests 0).
- node scripts/check-licences.mjs: ok, exit 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings", exit 0.
- git diff --name-status 0baa688..HEAD: exactly M eslint.config.js, M test/build/src-layout.test.ts, A test/lint/core-imports-allow.test.ts.
- git diff 1c360d5...HEAD -- package.json package-lock.json: 0 lines.
- grep -nP '[^\x00-\x7F]' over the three changed files: 0 lines; no backslash-u hex sequence in them either.
- git merge-tree --write-tree main HEAD (main afbe11c): exit 0, tree fafd64c589185076a678e9e3d2096c48d3c7b7ad, no conflict.

Changes in detail
- eslint.config.js (11 lines added, 4 removed; only T8's named places): coreImportsBase gets banModules(["perf_hooks"]) with a gf-arch26 message; the crypto entry's importNames ban-list becomes allowImportNames: ["createHash"] with a gf-arch26 message (one comment line above: allow-list, not ban-list); processNamedImports body becomes allowImportNames: ["default"] with a gf-arch26 message. Constant name and its use in the tier (a) call kept. tier(), the arrays, the L4 block and the global ignores object (and its comment lines) untouched.
- test/build/src-layout.test.ts: `fileName.includes("\\")` became `/[\\%]/.test(fileName)`; one new comment line (B3); one describe appended. Prettier reflowed one line in my appended src/cli case only.
- Deviation: none from the plan. The test file titles carry no raw % beyond vitest's %s.

For Security/NFR (the gf-arch26 additions to confirm), with test names
1. node:process tier (a) allow-list `default` (G1; criterion 19): includes the class-wide refusals beyond QE's names, the namespace import ("import * as p from node:process") and `export { hrtime } from "node:process"`, plus the bare twin. Tiers (b) and (c) keep the whole-module ban unchanged. Tests: describe "criterion 19" (refuses %s in book, allows the default import, gives no import error in src/cli).
2. node:crypto allow-list `createHash` (G2; criterion 20): includes randomUUIDv7, getRandomValues, webcrypto, the default import, the namespace import and the type import `Hash`. Every tier, via coreImportsBase. Tests: describe "criterion 20".
3. node:perf_hooks and perf_hooks whole-module ban (G3; criterion 21), every tier. Tests: describe "criterion 21".
4. B3 `%` refusal in any src/core specifier, refused and never decoded (criterion 22); the `%5c` case holds no backslash, so it is the B3-only proof. Tests: the B3 describe in src-layout.test.ts.
Red-first counts: 31 lint, 7 checker.
CAP-063 hazard (from the plan): criterion 22's `node:fs%2fpromises` case expects exactly one failure line; a later node: allow-list check must not add a second line for the same specifier.

Not checked: the Node 24.11.0 floor's exports (for example randomUUIDv7, process.getBuiltinModule): UNKNOWN - verify, only v26.12.1 installed; refusing a name the floor lacks costs nothing and no case depends on it. macOS not run. The integration merge onto main must rerun the full gate (CAP-058's invisible-chars guard on the new test file was not run here: it is on main, not on this branch).
